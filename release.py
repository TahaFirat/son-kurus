"""Son Kuruş web paketi ve tarayıcı doğrulaması."""
import hashlib
import json
import os
import subprocess
import sys
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo
import re
import time
import uuid
import shutil

ROOT = Path(__file__).resolve().parent
DIST = ROOT / "dist"
ARCHIVE = ROOT / "son-kurus-web.zip"
REPORT = ROOT / "release-report.json"
MANIFEST = "assets/release.json"
PAGES = {"index.html": ["pixel", "scene25d"], "sokakta-hayatta-kalma.html": ["street3d"]}
TARGETS = [
    dict(width=w, height=h, dpr=2 if w == 390 else 1, touch=w == 390)
    for w, h in [(390, 844), (1366, 768), (1440, 900), (1920, 1080)]
]


def digest(data):
    return hashlib.sha256(data).hexdigest()


def encode(value):
    return json.dumps(value, sort_keys=True, separators=(",", ":")).encode()


def hashes(files):
    return {name: digest(data) for name, data in files.items()}


def package():
    version = json.loads((ROOT / "package.json").read_text("utf-8"))["version"]
    if not re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+(?:-[\w.-]+)?", version):
        raise ValueError("Geçersiz sürüm")
    files = {path.relative_to(DIST).as_posix(): path.read_bytes()
             for path in DIST.rglob("*") if path.is_file()}
    files.pop(MANIFEST, None)
    for page in PAGES:
        files[page] = re.sub(rb'<meta name="game-release" content="[\w.-]+">', b'', files[page])
        if files[page].count(b"</head>") != 1:
            raise ValueError("Sayfa başlığı eksik")
    if any(not data.strip() for data in files.values()):
        raise ValueError("Paket boş dosya içeriyor")
    info = dict(version=version, pages=PAGES, targets=TARGETS)
    build = version + "-" + digest(encode([info, hashes(files)]))[:16]
    tag = f'<meta name="game-release" content="{build}">'.encode()
    for page in PAGES:
        files[page] = files[page].replace(b"</head>", tag + b"</head>")
    files[MANIFEST] = encode(dict(**info, id=build, files=hashes(files)))
    return files


def build_archive(files):
    for name in [*PAGES, MANIFEST]:
        (DIST / name).write_bytes(files[name])
    candidate = ARCHIVE.with_suffix(".zip.tmp")
    with ZipFile(candidate, "w") as archive:
        for name in sorted(files):
            archive.writestr(ZipInfo(name), files[name], compress_type=ZIP_DEFLATED)
    candidate.replace(ARCHIVE)
    REPORT.unlink(missing_ok=True)


def verify_archive(files):
    with ZipFile(ARCHIVE) as archive:
        if sorted(archive.namelist()) != sorted(files) or any(
            archive.read(name) != data or (DIST / name).read_bytes() != data
            for name, data in files.items()
        ):
            raise ValueError("ZIP ile derleme veya hedefler eşleşmiyor")
    return digest(ARCHIVE.read_bytes())


def verify(files):
    from test_api_smoke import ServerCase
    REPORT.unlink(missing_ok=True)
    sha = verify_archive(files)
    def blocked(step, reason):
        REPORT.write_bytes(encode(dict(release=json.loads(files[MANIFEST])["id"],
            packageSha256=sha, archiveMatched=True, targets=TARGETS, pages=PAGES,
            failedStep=step, reason=reason, verified=False)))
        sys.exit(reason)
    profile = ROOT / ".npm-local" / ("browser-" + uuid.uuid4().hex)
    profile.mkdir(parents=True)
    chrome = os.environ.get("CHROME_PATH")
    if not chrome and os.name == "nt":
        for cand in [
            r"C:\Program Files\Google\Chrome\Application\chrome.exe",
            r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
            r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
            r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        ]:
            if Path(cand).exists():
                chrome = cand
                break
    chrome = chrome or "chromium"
    chrome_env = dict(os.environ, CHROME_CRASHPAD_PIPE_NAME="")
    process = subprocess.Popen([chrome, "--headless=new", "--no-sandbox",
        "--disable-crash-reporter", "--disable-breakpad", "--noerrdialogs", "--disable-dev-shm-usage",
        "--disable-features=RendererCodeIntegrity,CalculateNativeWinOcclusion",
        "--no-first-run", "--no-default-browser-check",
        "--disable-background-networking", "--enable-unsafe-swiftshader", "--remote-debugging-port=0",
        f"--user-data-dir={profile}", "about:blank"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        env=chrome_env,
        creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
    try:
        endpoint = profile / "DevToolsActivePort"
        for _ in range(150):
            if endpoint.exists() and endpoint.read_text().splitlines():
                break
            if process.poll() is not None:
                break
            time.sleep(.1)
        if not endpoint.exists() or not endpoint.read_text().splitlines():
            blocked("chromium", "Tarayıcı bağlantısı kurulamadı. Görünümler doğrulanmadı.")
        port = int(endpoint.read_text().splitlines()[0])
        ServerCase.setUpClass()
        url = "http://%s:%s" % ServerCase.address
        report = profile / "report.json"
        env = dict(os.environ, PREVIEW_URL=url, CDP_PORT=str(port), PACKAGE_SHA256=sha, REPORT_PATH=str(report),
                   RELEASE_SINGLE_PROCESS="1" if os.name == "nt" else "0",
                   MANIFEST_SHA256=digest(files[MANIFEST]))
        for script in ("tests/release.mjs", "tests/preview.spec.mjs"):
            try:
                subprocess.run(["node", script], cwd=ROOT, env=env, check=True, timeout=240)
            except (subprocess.CalledProcessError, subprocess.TimeoutExpired):
                blocked(script, "Tarayıcı doğrulaması tamamlanamadı. Yayın onaylanmadı.")
        if verify_archive(files) != sha or package() != files:
            raise ValueError("Paket test sırasında değişti")
        report.replace(REPORT)
    finally:
        ServerCase.doClassCleanups()
        if process.poll() is None:
            process.terminate()
            process.wait(timeout=10)
        shutil.rmtree(profile, ignore_errors=True)


if __name__ == "__main__":
    if sys.argv[1:] == ["--verify"]:
        verify(package())
    elif not sys.argv[1:]:
        build_archive(package())
    else:
        sys.exit("Kullanım: python release.py [--verify]")
