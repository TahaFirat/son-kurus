"""T12. Yükseltme ve geri dönüşü ayrı kurulumlarda sına."""
import argparse
from datetime import datetime, timezone
from io import BytesIO
import json
import platform
import re
import subprocess
from contextlib import contextmanager
from uuid import uuid4
import shutil
from zipfile import ZipFile, BadZipFile

import release

# İlk sürüm için seçilen çıktı. Yeni bir derleme bunu kendiliğinden değiştiremez.
PIN = "10c4ddbc7500b852708bf2148941c413887a32bc25c1618880088b957f9fba09"
BACKUP = release.ROOT / ("rollback-" + PIN + ".zip")
REPORT = release.ROOT / "rollback-report.json"
OWNER = "Sürüm sorumlusu"


@contextmanager
def workspace():
    folder = release.ROOT / (".rollback-" + uuid4().hex)
    folder.mkdir()
    try:
        yield folder / "site"
    finally:
        if folder.resolve().parent == release.ROOT and not folder.is_symlink():
            shutil.rmtree(folder)


def install(data, destination, *, candidate_sha=None):
    if release.digest(data) != (candidate_sha or PIN):
        raise ValueError("Geri dönüş paketinin özeti eşleşmiyor.")
    with ZipFile(BytesIO(data)) as archive:
        manifest = json.loads(archive.read(release.MANIFEST))
        expected = manifest["files"]
        if sorted(archive.namelist()) != sorted([*expected, release.MANIFEST]):
            raise ValueError("Paket içeriği değişmiş.")
        destination.mkdir()
        for name in archive.namelist():
            if not re.fullmatch(r"[a-zA-Z0-9_-][a-zA-Z0-9_.-]*(/[a-zA-Z0-9_-][a-zA-Z0-9_.-]*)*", name):
                raise ValueError("Geçersiz dosya yolu.")
            target = destination / name
            target.parent.mkdir(parents=True, exist_ok=True)
            with target.open("xb") as out:
                out.write(archive.read(name))
            if name != release.MANIFEST and release.digest(target.read_bytes()) != expected[name]:
                raise ValueError("Kurulum doğrulanamadı.")
    return manifest["id"]


def rehearse():
    files = release.package()
    sha = release.verify_archive(files)
    data = release.ARCHIVE.read_bytes()
    if release.digest(data) != sha:
        raise ValueError("Aday doğrulamadan sonra değişti.")
    if not BACKUP.exists() and sha == PIN:
        with BACKUP.open("xb") as backup:
            backup.write(data)
    with workspace() as site, workspace() as candidate:
        build = install(BACKUP.read_bytes(), site)
        current = install(data, candidate, candidate_sha=sha)
        probe = subprocess.run(["node", "tests/rollback.mjs", str(site), str(candidate)], cwd=release.ROOT,
                               capture_output=True, timeout=45)
        if probe.returncode or probe.stdout.strip() != b"T12 OK":
            raise ValueError("Kayıt provası başarısız.")
    return dict(id="T12", owner=OWNER, release=current, packageSha256=sha,
                rollbackRelease=build, rollbackSha256=PIN, archive=BACKUP.name,
                testedAt=datetime.now(timezone.utc).isoformat(), environment=platform.system(),
                runtime=subprocess.check_output(["node", "-v"], timeout=5, text=True).strip(),
                scope="Önceki paket → aday → önceki paket" if sha != PIN else "İlk sürüm yeniden kuruldu.",
                expected="Temiz başlangıç ve kayıtlı devam çalışır. İlerleme yeniden kaydedilebilir.",
                observed="İki Tekir seçimi ve hedef, 3B mahalle durumu ve bozuk ana kayıttan yedeğe dönüş doğrulandı.",
                evidence="tests/rollback.mjs", engine="passed",
                recovery=["Dağıtımı durdur ve kayıtları koru.",
                          "npm run rollback:stage ile ayrı dizine kur. Paket özeti uyuşmazsa dur.",
                          "Uyumluluğu doğrulanmamış sürümün kayıt yazmasına izin verme.",
                          "Aynı kökende temiz ve kayıtlı profilleri doğrula. Yayın kararını kaydet."])


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--stage", action="store_true")
    args = parser.parse_args()
    if args.stage:
        target = release.ROOT / "rollback-site"
        with workspace() as site:
            build = install(BACKUP.read_bytes(), site)
            if target.exists():
                def inventory(root):
                    if root.is_symlink() or root.is_junction():
                        raise ValueError("Bağlantı kabul edilmez.")
                    result = {}
                    for path in root.rglob("*"):
                        if path.is_symlink() or path.is_junction():
                            raise ValueError("Bağlantı kabul edilmez.")
                        if path.is_file():
                            result[path.relative_to(root)] = release.digest(path.read_bytes())
                    return result
                if inventory(target) != inventory(site):
                    raise SystemExit("rollback-site farklı dosyalar içeriyor. Mevcut kurulum korundu.")
            else:
                site.rename(target)
        print("Geri dönüş kopyası hazır · rollback-site ·", build)
        return
    REPORT.unlink(missing_ok=True)
    result = rehearse()
    REPORT.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("G-06 · İzole yeniden kurulum ve kayıt sınamaları geçti ·", result["release"])


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, BadZipFile, KeyError, subprocess.SubprocessError):
        raise SystemExit("Geri dönüş doğrulanamadı. Paket ve kayıt uyumluluğu incelenene kadar yayını durdurun.")
