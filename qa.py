"""T01–T12 kanıtlarını paketle eşleştirir. Tarayıcı başlatmaz."""
import argparse
import json
import platform
import re
import subprocess
import sys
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


def label(value):
    require(isinstance(value, str) and 0 < len(value.strip()) <= 500 and value.isprintable()
            and not re.search(r"[{}<>]|://|Bearer |api[_-]?key|password|Traceback|\bat .+\(.*:\d+", value, re.I),
            "Metin boş veya güvenli değil.")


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
        label(row["owner"])
        browser = row["browser"]
        fields(browser, "status environment observed evidence reason testedAt")
        status = browser["status"]
        require(status in ("passed", "failed", "blocked", "out_of_scope"), case + " sonucu geçersiz.")
        for k in ("observed", "evidence", "testedAt"):
            label(browser[k])
        require(datetime.fromisoformat(browser["testedAt"]).tzinfo is not None, "Saat dilimi eksik.")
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
            require(datetime.fromisoformat(engine["testedAt"]).tzinfo is not None, "Motor zamanı eksik.")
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


def main():
    parser = argparse.ArgumentParser()
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--record", action="store_true",
                      help="Standart girdiden release, packageSha256 ve tests (T01–T12 tarayıcı kayıtları) al.")
    mode.add_argument("--record-denial", action="store_true",
                        help="Yalnızca AgentRelay gezinti onayı reddedildiyse yeni rapor oluştur.")
    parser.add_argument("--release", action="store_true", help="Engelli veya başarısız senaryoda yayını durdur.")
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
            archive = ROOT / ("qa-report-" + release.digest(previous) + ".json")
            if not archive.exists():
                with archive.open("xb") as backup:
                    backup.write(previous)
        with NamedTemporaryFile(dir=ROOT, mode="w", encoding="utf-8", delete=False) as temp:
            json.dump(report, temp, ensure_ascii=False, indent=2)
            temp.write("\n")
        ROOT.joinpath(temp.name).replace(REPORT)
    else:
        report = json.loads(REPORT.read_bytes())
        validate(report, package, results)
    rows = report["tests"]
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
