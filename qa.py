"""T01–T12 kanıtlarını paketle eşleştirir. Tarayıcı başlatmaz."""
import argparse
import json
import platform
import re
import subprocess
import sys
import unicodedata
from datetime import datetime, timezone
from tempfile import NamedTemporaryFile
from zipfile import BadZipFile

import release

ROOT = release.ROOT
REPORT = ROOT / "qa-report.json"
CASES = {
    "T01": ("QA", "İki temiz profilde İskele’de Lale ile ilk konuşmaya önceki ilerleme taşınmadan ulaşılır."),
    "T02": ("Oyun mantığı", "Hızlı çift onay tek karar üretir ve sonraki ekranı geçmez."),
    "T03": ("Oyun mantığı", "Tekir’in yerini söyleme ve saklama dallarında defter, Lale’nin konumu ve konuşması uyuşur."),
    "T04": ("Kayıt", "Sekme kapatılıp açılınca konum, saat, karar, defter ve çanta korunur. Sonraki etkileşim çalışır."),
    "T05": ("Kayıt", "Eksik ve okunamayan kayıt uygulanmaz. Sağlam kopyayla yeniden denenebilir."),
    "T06": ("Giriş", "Sekme değişimi ve dokunma iptalinden sonra hareket durur. Yeni komut tek tepki üretir."),
    "T07": ("Grafik", "Piksel, 2.5B ve 3B görünümlerde kontroller çalışır. Sunulan geçişte konum ve karar korunur."),
    "T08": ("Arayüz", "390×844, 1366×768 ve 1920×1080 ölçülerinde en uzun diyalog ve defter okunur. Son seçenek ve kapatma erişilebilirdir."),
    "T09": ("Ses", "Üç etkileşim ve sekmeye dönüş turunda ortam sesi katlanmaz, sessiz tercih korunur."),
    "T10": ("Performans", "15 sn ısınma ve 3 × 60 sn rotada p95 ortancası en çok 33,3 ms olur. Bellek eğilimi kaydedilir ve sürekli artış araştırılır."),
    "T11": ("Dağıtım", "Önbelleksiz açılışta kaynaklar gelir. Görsel kesintisi açıklanır veya yedek gösterilir. Erişim dönünce kayıt korunur."),
    "T12": ("Sürüm sorumlusu", "Yükseltme ve izole geri dönüşte kayıt korunur. İlk yayında gerekçe ve aynı paketi yeniden kurma sonucu kaydedilir."),
}
AUTO = list(CASES)[:6]


def identity():
    files = release.package()
    sources = sorted((ROOT / "src").rglob("*.ts")) + [ROOT / "tests/roadmap.mjs"]
    hashes = {p.relative_to(ROOT).as_posix(): release.digest(p.read_bytes()) for p in sources}
    return dict(release=json.loads(files[release.MANIFEST])["id"],
                packageSha256=release.verify_archive(files),
                sourceSha256=release.digest(release.encode(hashes)))


def probes():
    run = subprocess.run(["node", "tests/roadmap.mjs"], cwd=ROOT, capture_output=True, timeout=60)
    results = json.loads(run.stdout)
    if list(results) != AUTO or run.returncode != int(any(r["status"] == "failed" for r in results.values())):
        raise ValueError("Motor sonuçları eksik.")
    return results


def require(condition, message):
    if not condition:
        raise ValueError(message)


def fields(obj, names):
    require(isinstance(obj, dict) and set(obj) == set(names.split()), "Eksik veya beklenmeyen alan.")


UNSAFE = re.compile(
    r"[^\w .,·×’'!?()/%:+–—-]|://|\.\.|%[0-9a-f]{2}|[\w-]{24,}|"
    r"bearer\b|authorization|api[ _-]?key|password|passwd|secret|token|private[ _-]?key|"
    r"cookie|session[ _-]?id|gizli anahtar|parola|şifre|(?:sk|ghp|github_pat|xox[baprs])[-_]|"
    r"AKIA[A-Z0-9]{16}|AIza[\w-]+|eyJ[\w-]+\.|"
    r"traceback|stack[ _-]?trace|\bat\s+\S+.*:\d+|\bfile .+line \d+|"
    r"\.(?:[cm]?[jt]sx?|py|html):\d+|:\d+:\d+|"
    r"localstorage|sessionstorage|sonkurus\.|['\w]\s*:\s*['\w-]", re.I)


def label(value):
    require(isinstance(value, str) and 0 < len(value.strip()) <= 500 and value.isprintable()
            and not UNSAFE.search(unicodedata.normalize("NFKC", value)),
            "Metin boş veya güvenli değil.")


def timestamp(value):
    require(isinstance(value, str) and re.fullmatch(
        r"[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(?:\.[0-9]{1,6})?(?:Z|[+-][0-9]{2}:[0-9]{2})",
        value) and datetime.fromisoformat(value.replace("Z", "+00:00")).tzinfo is not None,
        "Test zamanı geçersiz.")


def validate(report, package, results):
    fields(report, "release packageSha256 sourceSha256 tests")
    require(all(report[k] == v for k, v in package.items()), "Paket veya test kaynağı değişti.")
    rows = report["tests"]
    require(isinstance(rows, list) and [r.get("id") for r in rows] == list(CASES),
            "T01–T12 sırası veya sayısı hatalı.")
    for row in rows:
        case = row["id"]
        fields(row, "id owner expected browser status" + (" engine" if case in AUTO else ""))
        require(row["expected"] == CASES[case][1], case + " beklentisi değişti.")
        require(row["owner"] == CASES[case][0], "Sorumlu geçersiz.")
        browser = row["browser"]
        fields(browser, "status environment observed evidence reason testedAt")
        status = browser["status"]
        require(status in ("passed", "failed", "blocked", "out_of_scope"), case + " sonucu geçersiz.")
        for k in ("observed", "evidence"):
            label(browser[k])
        timestamp(browser["testedAt"])
        env = browser["environment"]
        fields(env, "device os browser viewport view")
        for value in env.values():
            label(value)
        if browser["evidence"] == DENIAL:
            require(status == "blocked", "Onay engeli yalnızca engelli olarak kaydedilebilir.")
        if status in ("blocked", "out_of_scope"):
            label(browser["reason"])
        else:
            require(browser["reason"] == "" and all(v.strip() != "Ölçülemedi" for v in env.values()),
                    case + " tarayıcı kanıtı eksik.")
        if case in AUTO:
            engine = row["engine"]
            fields(engine, "status observed environment evidence testedAt")
            label(engine["environment"])
            label(engine["observed"])
            timestamp(engine["testedAt"])
            require(engine["status"] in ("passed", "failed"), "Motor sonucu geçersiz.")
            require(engine["evidence"] == "tests/roadmap.mjs#" + case and
                    all(engine[k] == results[case][k] for k in ("status", "observed")),
                    case + " motor kanıtı tekrarlanamadı.")
            if engine["status"] == "failed":
                status = "failed"
        require(row["status"] == status, case + " sonucu kanıtla uyuşmuyor.")


DENIAL = "AgentRelay browser_navigate · MCP çağrısı onay gerektirdi, oturumda onay kapalıydı."


def record(package, results, observations=None):
    now = datetime.now(timezone.utc).isoformat()
    system = platform.system() + " " + platform.release()
    node = subprocess.check_output(["node", "--version"], text=True, timeout=10).strip()
    rows = []
    if observations is not None:
        fields(observations, "release packageSha256 tests")
        require(all(observations[k] == package[k] for k in ("release", "packageSha256")),
                "Gözlemler farklı pakete ait.")
        fields(observations["tests"], " ".join(CASES))
    for case, (owner, expected) in CASES.items():
        if observations is None:
            browser = dict(
                status="blocked", testedAt=now, evidence=DENIAL,
                reason="Yerel paket önizlemesine tarayıcı erişimi engellendi.",
                observed="Gezinti başlamadı. Bu senaryoda tarayıcı davranışı gözlenemedi.",
                environment=dict(device=platform.machine(), os=system, browser="Ölçülemedi",
                                 viewport="Ölçülemedi", view="Ölçülemedi"))
        else:
            browser = observations["tests"][case]
        row = dict(id=case, expected=expected, owner=owner, browser=browser, status=browser["status"])
        if case in AUTO:
            row["engine"] = dict(**results[case], testedAt=now, evidence="tests/roadmap.mjs#" + case,
                                 environment=f"{system} · Node {node} · bellek içi profil ve yapay DOM")
            if results[case]["status"] == "failed":
                row["status"] = "failed"
        rows.append(row)
    return dict(**package, tests=rows)


def archive_previous(raw):
    old = json.loads(raw)
    package = {k: old[k] for k in ("release", "packageSha256", "sourceSha256")}
    require(re.fullmatch(r"\d+\.\d+\.\d+(?:-[\w.-]+)?-[a-f0-9]{16}", package["release"])
            and all(re.fullmatch(r"[a-f0-9]{64}", package[k]) for k in ("packageSha256", "sourceSha256")),
            "Arşiv kimliği geçersiz.")
    # Eski paketi yeniden çalıştırmadan biçimi ve metinleri denetle.
    validate(old, package, {r["id"]: r["engine"] for r in old["tests"] if r["id"] in AUTO})
    data = (json.dumps(old, ensure_ascii=False, indent=2) + "\n").encode()
    archive = ROOT / ("qa-report-" + release.digest(data) + ".json")
    if not archive.exists():
        with archive.open("xb") as backup:
            backup.write(data)


def verify_recovery(package):
    import rollback
    browser = json.loads((ROOT / "recovery-report.json").read_bytes())
    engine = json.loads(rollback.REPORT.read_bytes())
    for report in (browser, engine):
        timestamp(report["testedAt"])
        require(all(report[key] == package[key] for key in ("release", "packageSha256")),
                "Prova farklı sürüme ait.")
    require(engine["engine"] == "passed" and engine["rollbackSha256"] == rollback.PIN
            and release.digest(rollback.BACKUP.read_bytes()) == rollback.PIN
            and browser["rollbackRelease"] == engine["rollbackRelease"]
            and browser["status"] == "passed" and browser["ids"] == ["T11", "T12"]
            and browser["model"] == "assets/models/trashcan.glb"
            and browser["responses"][:2] == [503, 200]
            and browser["checks"] == ["fallback", "ready", "resumed", "decision", "rollback"],
            "Kesinti veya geri dönüş kanıtı eksik.")


def main():
    parser = argparse.ArgumentParser()
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--record", action="store_true",
                      help="Standart girdiden release, packageSha256 ve tests (T01–T12 tarayıcı kayıtları) al.")
    mode.add_argument("--record-denial", action="store_true",
                        help="Yalnızca AgentRelay gezinti onayı reddedildiyse yeni rapor oluştur.")
    parser.add_argument("--release", action="store_true", help="Engelli veya başarısız senaryoda yayını durdur.")
    parser.add_argument("--recovery", action="store_true", help="T11 ve T12 kanıtlarını doğrula.")
    args = parser.parse_args()
    package = identity()
    results = probes()
    if args.record_denial or args.record:
        observations = None
        if args.record:
            raw = sys.stdin.buffer.read(65537)
            require(len(raw) <= 65536, "Girdi çok büyük.")
            observations = json.loads(raw)
            require(isinstance(observations, dict), "Girdi geçersiz.")
        report = record(package, results, observations)
        validate(report, package, results)
        if REPORT.exists():
            previous = REPORT.read_bytes()
            require(args.record or json.loads(previous)["packageSha256"] != package["packageSha256"],
                    "Mevcut rapor korunuyor.")
            archive_previous(previous)
        with NamedTemporaryFile(dir=ROOT, mode="w", encoding="utf-8", delete=False) as temp:
            json.dump(report, temp, ensure_ascii=False, indent=2)
            temp.write("\n")
        ROOT.joinpath(temp.name).replace(REPORT)
    else:
        report = json.loads(REPORT.read_bytes())
        validate(report, package, results)
    rows = report["tests"]
    if args.recovery or args.release:
        verify_recovery(package)
        require(all(r["status"] == "passed" for r in rows[-2:]), "T11 veya T12 açık.")
        print("F3 · T11 ve T12 doğrulandı.")
    failed = sum(r["status"] == "failed" for r in rows)
    blocked = sum(r["status"] == "blocked" for r in rows)
    passed = sum(r["status"] == "passed" for r in rows)
    print(f"Motor · {sum(r['status']=='passed' for r in results.values())}/{len(results)} geçti")
    print(f"G-02 · {len(rows)} kayıt doğrulandı · {passed} geçti · {failed} başarısız · "
          f"{blocked} engelli · {len(rows)-passed-failed-blocked} kapsam dışı")
    if failed or (args.release and (blocked or not passed)):
        raise SystemExit("Yayın için açık testler var.")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, TypeError, AttributeError, KeyError, BadZipFile, RecursionError, subprocess.SubprocessError):
        raise SystemExit("QA raporu, paket veya motor kanıtı doğrulanamadı.")
