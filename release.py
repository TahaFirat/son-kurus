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


def verify(files):
    from test_api_smoke import ServerCase
    with ZipFile(ARCHIVE) as archive:
        if sorted(archive.namelist()) != sorted(files) or any(
            archive.read(name) != data or (DIST / name).read_bytes() != data
            for name, data in files.items()
        ):
            raise ValueError("ZIP ile derleme veya hedefler eşleşmiyor")
    sha = digest(ARCHIVE.read_bytes())
    profile = ROOT / ".npm-local" / ("browser-" + uuid.uuid4().hex)
    profile.mkdir(parents=True)
    chrome = os.environ.get("CHROME_PATH")
    if not chrome and os.name == "nt":
        cache = Path(os.environ["LOCALAPPDATA"]) / "ms-playwright"
        shells = sorted(cache.glob("chromium_headless_shell-*/*/chrome-headless-shell.exe"))
        chrome = str(shells[-1]) if shells else r"C:\Program Files\Google\Chrome\Application\chrome.exe"
    chrome = chrome or "chromium"
    process = subprocess.Popen([chrome, "--headless", "--no-first-run", "--no-default-browser-check",
        "--disable-background-networking", "--enable-unsafe-swiftshader", "--remote-debugging-port=0",
        f"--user-data-dir={profile}", "about:blank"], stderr=None,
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
            raise RuntimeError("Tarayıcı başlatılamadı. CHROME_PATH ayarını kontrol edin.")
        port = int(endpoint.read_text().splitlines()[0])
        ServerCase.setUpClass()
        url = "http://%s:%s" % ServerCase.address
        env = dict(os.environ, PREVIEW_URL=url, CDP_PORT=str(port), PACKAGE_SHA256=sha,
                   MANIFEST_SHA256=digest(files[MANIFEST]))
        subprocess.run(["node", "tests/release.mjs"], cwd=ROOT, env=env, check=True)
        subprocess.run(["node", "tests/preview.spec.mjs"], cwd=ROOT, env=env, check=True)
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
