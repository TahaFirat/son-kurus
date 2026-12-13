"""Run the packaged site on an isolated loopback origin for AgentRelay."""
import json
import mimetypes
import os
import secrets
import sys
import threading
import time
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote

import release
from app import MEDIA_TYPES


def preview(recovery=False):
    files = release.package()
    sha = release.verify_archive(files)
    token = secrets.token_hex(16)
    model = "assets/models/trashcan.glb"
    attempts = []
    if recovery:
        import rollback
        with rollback.workspace() as site:
            prior = rollback.install(rollback.BACKUP.read_bytes(), site)
            old = {"previous/" + p.relative_to(site).as_posix(): p.read_bytes()
                   for p in site.rglob("*") if p.is_file()}
    test = "tests/recovery.html" if recovery else "tests/release.html"
    page = (release.ROOT / test).read_bytes().replace(b"__PREVIEW_NONCE__", token.encode())
    complete = threading.Event()
    lock = threading.Lock()

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def respond(self, status, body=b"", mime="text/plain"):
            self.send_response(status)
            self.send_header("Content-Type", mime)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Referrer-Policy", "no-referrer")
            self.end_headers()
            self.wfile.write(body)

        def do_GET(self):
            if self.headers.get("Host") != address:
                return self.respond(403)
            if self.path == "/test":
                return self.respond(200, page, "text/html; charset=utf-8")
            name = unquote(self.path.split("?")[0][1:]) or "index.html"
            if recovery and name in old:
                mime = MEDIA_TYPES.get(Path(name).suffix) or mimetypes.guess_type(name)[0]
                return self.respond(200, old[name], mime or "application/octet-stream")
            if name not in files:
                return self.respond(404)
            if recovery and name == model:
                with lock:
                    attempts.append(503 if not attempts else 200)
                    if len(attempts) == 1:
                        return self.respond(503)
            mime = MEDIA_TYPES.get(Path(name).suffix) or mimetypes.guess_type(name)[0]
            self.respond(200, files[name], mime or "application/octet-stream")

        def do_POST(self):
            if (self.path != "/test" or self.headers.get("Host") != address
                    or self.headers.get("Origin") != origin
                    or not secrets.compare_digest(self.headers.get("X-Preview-Nonce", "").encode(), token.encode())):
                return self.respond(403)
            with lock:
                if complete.is_set():
                    return self.respond(409)
                self.record()

        def record(self):
            try:
                size = int(self.headers.get("Content-Length", "0"))
                if not 0 < size <= 16384:
                    return self.respond(400)
                rows = json.loads(self.rfile.read(size))
                if recovery:
                    if (attempts[:2] != [503, 200] or rows != ["fallback", "ready", "resumed", "decision", "rollback"]
                            or release.verify_archive(files) != sha):
                        return self.respond(409)
                    result = dict(ids=["T11", "T12"], rollbackRelease=prior, release=json.loads(files[release.MANIFEST])["id"],
                                  packageSha256=sha, testedAt=datetime.now(timezone.utc).isoformat(),
                                  model=model, responses=attempts, checks=rows, evidence=test,
                                  owner="Dağıtım", status="passed")
                    (release.ROOT / "recovery-report.json").write_bytes(release.encode(result))
                    self.respond(200, b"OK")
                    complete.set()
                    return
                previous = json.loads(release.REPORT.read_bytes()) if release.REPORT.exists() else None
                result = release.combine(files, sha, rows, previous)
                if release.package() != files or release.verify_archive(files) != sha:
                    return self.respond(409)
                result["testedAt"] = datetime.now(timezone.utc).isoformat()
                temp = release.REPORT.with_suffix(".tmp")
                temp.write_bytes(release.encode(result))
                temp.replace(release.REPORT)
                self.respond(200, release.encode(result), "application/json")
                if result["verified"] or all(c["deviceMatched"] for c in result["checks"]):
                    complete.set()
                else:
                    print("Eksik cihaz profili için aynı adresi diğer profilde açın.", flush=True)
            except (ValueError, OSError, KeyError, TypeError, AttributeError, RecursionError):
                self.respond(400)

    with ThreadingHTTPServer(("127.0.0.1", int(os.environ.get("PORT", "0"))), Handler) as server:
        address = "127.0.0.1:%d" % server.server_port
        origin = "http://" + address
        print("AgentRelay test adresi", origin + "/test", flush=True)
        server.timeout = 1
        deadline = time.monotonic() + 300
        while not complete.is_set() and time.monotonic() < deadline:
            server.handle_request()
        if not complete.is_set():
            raise SystemExit("Tarayıcı testi zaman aşımına uğradı.")


if __name__ == "__main__":
    preview("--recovery" in sys.argv)

