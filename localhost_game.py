"""Serve only the packaged game on this computer."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit, unquote
from zipfile import ZipFile
import mimetypes
import sys
import webbrowser

URL = "http://localhost:8000/"
MIME = {".js": "application/javascript", ".mjs": "application/javascript", ".css": "text/css; charset=utf-8",
        ".glb": "model/gltf-binary", ".hdr": "image/vnd.radiance", ".png": "image/png",
        ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml",
        ".ttf": "font/ttf", ".html": "text/html; charset=utf-8"}

class Game(BaseHTTPRequestHandler):
    def do_HEAD(self):
        self.do_GET(False)

    def do_GET(self, body=True):
        path = unquote(urlsplit(self.path).path).lstrip("/") or "index.html"
        if path not in files:
            self.send_error(404)
            return
        data = files[path]
        self.send_response(200)
        self.send_header("Content-Type", MIME.get(Path(path).suffix) or mimetypes.guess_type(path)[0] or "application/octet-stream")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        if body:
            self.wfile.write(data)

    def log_message(self, *args):
        pass

if __name__ == "__main__":
    with ZipFile(Path(__file__).with_name("son-kurus-web.zip")) as archive:
        files = {name: archive.read(name) for name in archive.namelist()}
    try:
        server = ThreadingHTTPServer(("127.0.0.1", 8000), Game)
    except OSError:
        sys.exit("8000 portu kullanilamiyor. Oyun zaten aciksa " + URL + " adresine git.")
    with server:
        print("Son Kurus", URL, "  Durdurmak icin Ctrl+C", flush=True)
        if "--open" in sys.argv:
            webbrowser.open(URL)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
