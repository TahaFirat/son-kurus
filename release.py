"""Son Kuruş web paketi ve tarayıcı doğrulaması."""
import hashlib
import json
import sys
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo
import re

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
    files = {}
    for path in DIST.rglob("*"):
        if path.is_symlink() or not path.resolve().is_relative_to(DIST.resolve()):
            raise ValueError("Paket dışında dosya bağlantısı")
        if path.is_file():
            files[path.relative_to(DIST).as_posix()] = path.read_bytes()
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


def evaluate(files, sha, observations):
    manifest = json.loads(files[MANIFEST])
    expected = [(page, view, target) for target in TARGETS
                for page, views in PAGES.items() for view in views]
    if not isinstance(observations, list) or len(observations) != len(expected):
        raise ValueError("Eksik veya fazla test sonucu")
    checks = []
    for row, (page, view, target) in zip(observations, expected):
        if not isinstance(row, dict):
            raise ValueError("Geçersiz test sonucu")
        identity = dict(path=page, view=view, release=manifest["id"],
                        width=target["width"], height=target["height"])
        actual = {key: row.get(key) for key in ("dpr", "touch", "ready", "fits")}
        if (any(row.get(k) != v for k, v in identity.items())
                or type(actual["dpr"]) not in (int, float) or not 0 < actual["dpr"] <= 16
                or any(type(actual[k]) is not bool for k in ("touch", "ready", "fits"))):
            raise ValueError("Sürüm, görünüm veya cihaz bilgisi geçersiz")
        matched = all(actual[k] == target[k] for k in ("dpr", "touch"))
        checks.append(dict(**identity, **actual, deviceMatched=matched))
    return dict(release=manifest["id"], packageSha256=sha, manifestSha256=digest(files[MANIFEST]),
                targets=TARGETS, pages=PAGES, checks=checks,
                verified=all(c["ready"] and c["fits"] and c["deviceMatched"] for c in checks))


def combine(files, sha, rows, previous):
    """Keep matching profiles from this exact package across browser runs."""
    current = evaluate(files, sha, rows)
    if not previous or previous.get("packageSha256") != sha or not previous.get("checks"):
        return current
    prior = evaluate(files, sha, previous["checks"])
    if any(previous.get(key) != prior[key] for key in ("release", "manifestSha256", "targets", "pages")):
        return current
    selected = [old if old["deviceMatched"] and not new["deviceMatched"] else new
                for old, new in zip(prior["checks"], current["checks"])]
    return evaluate(files, sha, selected)


def verify(files):
    sha = verify_archive(files)
    if not REPORT.exists():
        sys.exit("Tarayıcı raporu yok. npm run preview:release ile testi başlatın.")
    try:
        result = json.loads(REPORT.read_bytes())
        expected = evaluate(files, sha, result["checks"])
    except (ValueError, TypeError, KeyError):
        sys.exit("Tarayıcı raporu eksik veya geçersiz.")
    if any(encode(result.get(k)) != encode(v) for k, v in expected.items()) or not expected["verified"]:
        sys.exit("Paket, görünüm veya cihaz doğrulaması eksik.")
    print(expected["release"], sha)


if __name__ == "__main__":
    if sys.argv[1:] == ["--verify"]:
        verify(package())
    elif not sys.argv[1:]:
        build_archive(package())
    else:
        sys.exit("Kullanım: python release.py [--verify]")
