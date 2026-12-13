# Son Kuruş · 13 Aralık 2026

Sürüm sorumlusu için karar **yerel önizlemeyle sınırlı tut**. Aday `1.0.0-69fe7568ae905551`, uyumlu geri dönüş paketi `1.0.0-1f22772de3153194`. Genel dağıtım ve 30 dakikalık izleme başlamadı.

| Kontrol | Sonuç | Kanıt |
|---|---|---|
| ZIP ve sunulan içerik | 42 dosyanın özeti, türü ve doluluğu doğrulandı | `test_package.py` |
| Açılış ve yenileme | Piksel, 2.5B ve 3B görünümler dört boyutta açıldı. Tam cihaz eşleşmesi eksik | `release-report.json` |
| T11 | 503 sırasında yedek model çizildi. İkinci istek 200 döndü ve kayıt açıldı | `recovery-report.json` |
| T12 | Tarayıcıda önceki paketin kaydı adayda ilerletildi. Tekir kararı eski pakette korundu. İki karar ve 3B kayıt ayrıca motor düzeyinde doğrulandı | `recovery-report.json`, `rollback-report.json` |
| Kanıt güvenliği | Test raporlarında ham kayıt ve çağrı yığını tutulmuyor | `test_qa.py` |
| İlerleme ve giriş | Altı motor testi geçti. T01–T10 için bu pakette tam tarayıcı kanıtı eksik | `qa-report.json` |

Prova için `npm run test:rollback` ardından `npm run preview:recovery` çalıştırılır. Yazdırılan geçici adres boş bir tarayıcı profilinde açılır. Kayıtlı kanıtlar `npm run test:recovery` ile denetlenir.

Kayıt kaybı, açılış çökmesi veya ilerleme engelinde dağıtımı durdur. Oyuncu kayıtlarını koru. `npm run rollback:stage` ile sabit özeti doğrulanmış paketi ayrı dizine kur. Uyumlu kayıt kopyasında devamı ve temiz başlangıcı doğrulamadan kayıt yazmayı açma. Yeniden dağıtımdan önce açık cihaz ve tarayıcı kontrollerini tamamla.
