# Son Kuruş · Uygulama yol haritası ve test planı

**T-05 · 13 Aralık 2026 · Yerel inceleme · `1.0.0-c14525889ef95f67`**

[Araştırma](01-RESEARCH.md) · [Motor ve API](02-ARCHITECTURE.md) · [Tasarım kararları](03-DESIGN-SPEC.md)

**Karar** · Önce yan yana geçişleri görüntü üzerinde doğrula ve aynı noktada birbiriyle yarışan eylemleri düzelt. Mevcut testler kayıt, konuşma ve ulaşım için dayanak sağlıyor. Bu belge çalışmasında kaynak kod, derlenmiş paket ve yayın durumu değişmedi.

## Kanıt defteri

| İnceleme | Sonuç | Kapsam |
|---|---|---|
| `npm test` · Node 24.23.0 | Geçti | [40 motor testi](../tests/core/engine.test.mjs), [5 veri ve varlık testi](../tests/content/world_data.spec.mjs), [genel kontroller](../tests/smoke.mjs) ve [T01–T06](../tests/roadmap.mjs). Bu çalıştırmada 18 günlük otomatik deneme 100/100 sonuç verdi. Bu sayı gerçek oyuncu başarısını ölçmez. |
| `python -B -m unittest test_api_smoke test_static_assets` | 9 test geçti | [HTTP hata ve sağlık yanıtları](../test_api_smoke.py) ile [statik dosyalar](../test_static_assets.py). |
| Canlı oyun · AgentRelay · 619 × 550 | Kısmen doğrulandı | Temiz başlangıç, Tekir’in yerini söyleme, yardım reddi, yenileme, günlük, sefer, kamera seçimi ve tarifle barınağa yürüyüş. İncelenen anlarda tarayıcı tanılamasında hata kaydı yoktu. |
| Yakın geçiş deneyi | Üç hızda aynı sonuç | 30, 60 ve 120 kare/sn girişlerinde 24’er yan yana geçiş. Geçit dışındaki yakın örneklerde şerit ve derinlik değişimi sıfır. Aşağıdaki yöntem yalnızca simülasyon verisini sınar. |
| Çizim ve gerçek cihazlar | Açık | Ekran görüntüsü aracı çekim bilgisi döndürdü. Görüntü pikselleri incelenemedi. Ayak teması, anlık kaybolma, fiziksel dokunma, ses kalitesi ve cihaz performansı onaylanmadı. |

[İlk oturum](F0-ILK-OTURUM.md) ve [yayın notu](F3-YAYIN.md) daha eski paket kimlikleri taşıyor. Eski bir prova yeni paketin onayı olarak kullanılamaz.

## Sıradaki işler

| Öncelik | Kapsam ve dosya | Tamamlanma ölçütü |
|---|---|---|
| 1 · Hareket | [Traffic](../src/graphics/Traffic.ts), [PixelStreet](../src/graphics/PixelStreet.ts), [Scene25D](../src/graphics/Scene25D.ts), [Resident](../src/graphics/Resident.ts) | T13 ve T14’te aynı yaya yaklaşmadan ayrılışa kadar izlenir. Geçit dışında sebepsiz dikey sıçrama, kimlik değişimi veya kayıp kare bulunmaz. |
| 1 · Eylem erişimi | [GameEngine](../src/core/GameEngine.ts) içindeki `site`, `nearby`, `requestHelp` ile [UIManager](../src/ui/UIManager.ts) içindeki `#actions` ve `#ask` | T15 ve T16 geçer. Lale ve seferler aynı noktada erişilir. Aynı kişiye yol sormak için ikinci yardım hakkı verilmez. |
| 1 · İşlem sonucu | `finishConversation`, `choices`, [Dialogue](../src/ui/Dialogue.ts), [Notebook](../src/ui/Notebook.ts) | T17 ve T18 geçer. Son dakika işleminin süresi ve sonucu açıkça görünür. Yenilemede ikinci kazanç yoktur. |
| 2 · Ekran ve ses | [ui.css](../src/styles/ui.css), `UIManager`, [ProceduralAudio](../src/audio/ProceduralAudio.ts) | T06–T10 üç görünümde tekrarlanır. En uzun satır, kayıt uyarısı, hareket azaltma ve ses kapalı akış için sonuç kaydedilir. |
| 3 · Günlük hayat | Barınak, fırın ve geri dönüş önerisini mevcut saat ve işletme güveniyle bağla. | T19’da oyuncu vardiya sonunu, yola ne zaman çıkacağını ve kapı şartını önceden anlayabilir. T01–T06 tekrar geçer. |
| 4 · Yayın | [Paketleme](../release.py), [önizleme](../release_preview.py), [geri dönüş](../rollback.py) | T11–T12 güncel paketle tamamlanır. Aşağıdaki yayın kontrolü aynı sürüm kimliğiyle kaydedilir. |

## Yeniden üretilebilen bulgular

### Durakta Lale otobüs eylemini kapatıyor · T15

1. İskele’de Lale’ye Tekir’in durakta olduğunu söyle. `catDecision=1` olmalı.
2. İlk blokta en sola, `x=-5` konumuna git. E ile sunulan eylemi kaydet.
3. Aynı konumda M ile 4. bloğa giden otobüsü dene. İkinci denemede Lale’ye yerini söylemeden aynı adımları tekrarla.

Motor deneyinde `catDecision=0` ve `2` için “Otobüs seferleri”, `1` için yalnız “Lale ile konuş” çıktı. Üç durumda da haritadan `ride(3)` çalıştı. Saat 06.00’dan 06.10’a, bakiye ₺60’tan ₺54’e geldi. **Geçici çözüm** olarak ilk blokta M ile haritayı açıp “Bin” seçilebilir. Düzeltilmiş akışta iki eylem tek bir durak panelinde yer almalı.

### Yardım istenmiş kişi klavyeyle yeniden seçilemiyor · T16

Tamirciyle başlangıçta `seed=2` ve `id=0` kullan. Yiyecek isteyince ekmek gelir ve saat 06.02 olur. Sokağa dönünce `helper` aynı kişiyi atlar. Doğrudan `requestHelp(0)` çağrısı ise sohbeti açar ve `shareFood()` başarılı olur. Aynı başlangıçta `seed=1` ile ret dalını sına. Her iki dalda da yardım hakkı kullanılmıştır. Sorun, paylaşım ve tarif seçeneklerine yeniden ulaşma yolundadır.

### Gece sınırı ve paket saatleri · T17–T18

Dakikayı doğrudan ayarlayan motor deneylerinde `seed=2` ve `event=4` kullanıldı. Böylece önceki saatlerin rastlantısal olayları ölçüme karışmadı. Her satıra ayrı başlangıçla girildi.

| Başlangıç | Denenen işlem | Mevcut sonuç |
|---|---|---|
| 21.44 / 21.45 | Beş dakikalık paket alımı | İlkinde 21.49’da bitti. İkincisi “Bugün artık çok geç” gerekçesiyle engellendi. |
| 21.50 / 21.51 | Doğru kapıda ₺65 teslim ödülü, aynı işlem iki kez çağrıldı | İlkinde ₺60 → ₺125, `delivery=-2` ve tek gece geçişi. İkincisinde ₺60 korundu ve işlem engellendi. |
| 21.57 | Sevgi’den yiyecek iste | 21.59’da bir ekmek ve sohbet sonucu görüldü. |
| 21.58 / 21.59 | Aynı iki dakikalık istek | İki durumda da bir ekmek ve günlük kaydı oluştu. Durum doğrudan `NIGHT_EVENT` oldu. İkinci denemede saat yalnız bir dakika ilerledi. |

**Önerilen karar** · Tam süresi güne sığmayan işlemi başlamadan engelle. Tam 22.00’de biten işlem için gece seçiminin üstünde sonuç özeti göster. Tamamlanmış işlemi aynı karede gelen ikinci onayla tekrar çalıştırma. Bu davranış henüz uygulanmadı.

## Hareket deneyini tekrarlama

[Motor testindeki](../tests/core/engine.test.mjs) bellek içi depolamayı ve modül çözümlemesini kullan. Her giriş hızı için depoyu boşalt. Yeni bir `GameEngine` oluştur, `start(0)` çağır, `p.seed=2` yap, kaydet ve `traffic` alanına `new Traffic(() => 0.5)` ata. Trafik kendi rastgele sayı üreticisini kullandığından yalnız oyun başlangıç değerini sabitlemek yeterli değildir.

1. 60 simülasyon saniyesi boyunca `tick(1/fps)` çağır. İlk 10 saniye sağa, sonra sola koş. Her 10 saniyede yön değiştir. Her kare `running=true` ver.
2. Her çağrıdan önce oyuncunun `x` değerini ve yaya alanlarını kopyala. Aynı `id` için önceki ve sonraki karede `crossing=0` ve son mesafe 1,3 birimden küçükse örneği incele.
3. İki karenin işaretli yaya-oyuncu mesafelerinin çarpımı negatifse bir geçiş say. Uygun yakın örneklerde `lane` veya `depth` değişirse ayrı sayaç artır. Geçit başlangıçlarını `crossing` sıfırdan pozitif değere geçtiğinde say.

| Giriş hızı | Yakın geçiş | Geçide giriş | Yakında şerit veya derinlik değişimi | Son x | Oyun dakikası |
|---|---:|---:|---:|---:|---:|
| 30 kare/sn | 24 | 12 | 0 | 18,8614 | 361 |
| 60 kare/sn | 24 | 12 | 0 | 18,8614 | 361 |
| 120 kare/sn | 24 | 12 | 0 | 18,8614 | 361 |

**Ayrı geometri deneyi.** `Resident(2)` için kök yükseklik 0, zaman 0 ve şemsiye kapalıyken tam bir adımı 120 eşit fazda örnekle. `pose` ve `updateMatrixWorld(true)` sonrasında iki alt bacak ağının tüm köşelerini dünya uzayına çevir. Her fazın en küçük Y değeri, hareketsiz durumda yaklaşık −0,011, 0,68 adım genliğinde −0,065 ile −0,030 arasındaydı. Bu örnekte en alttaki nokta kök düzleminin altında kaldı. Yüzey, kamera ve gölge hesaba katılmadan oyuncunun gördüğü hatanın nedeni belirlenemez.

**Canlı takip.** Aynı kişinin yaklaşma, üst üste gelme ve ayrılma anlarını AgentRelay ile karşılaştır. Konum ve şerit sabitken yalnız ayaklar sıçrıyorsa poz ve çizim sırasını izle. Bütün sokak birlikte kayıyorsa kamera ve ölçeklemeyi incele. Kişi görünür listeden düşüyorsa kamera sınırını kontrol et. Kişi listede kalıyorsa oyuncu, şemsiye, araç ve ekran panelinin örtmesini ayrı ayrı dene.

## Kabul testleri

T01–T06 kimlikleri mevcut otomasyonla uyumludur. T13–T19 ek kabul senaryolarıdır. Bu satırlar tek başına otomasyon veya başarı kaydı oluşturmaz.

| Kimlik | Deneme | Beklenen sonuç |
|---|---|---|
| T01 | İki boş profilde ilk kapıya git. | Lale iki yanıt sunar. Yeni profilde başkasının ilerlemesi yoktur. |
| T02 | Metin akarken ve bittikten sonra çift onay ver. | Tek karar ve tek günlük satırı. Sonraki panel yanlışlıkla atlanmaz. |
| T03 | İki ayrı profilde Tekir’in yerini söyle ve sakla. | İlk dalda Lale durakta, ikinci dalda kapıda. Not ve ikinci konuşma eşleşir. |
| T04 | Karar, yardım ve tarif sonrasında yenile. | Konum, günlük, çanta, hedef ve haklar korunur. Açık konuşma ve hareket yeniden başlamaz. |
| T05 | Kopya kayıtta eksik alan, geçersiz değer ve yazma hatası dene. | Menü kurtarma sunar. Hatalı yazımda başarı gösterilmez. Tekrar deneme son ilerlemeyi korur. |
| T06 | Hareket ederken odağı kaybet, dokunmayı iptal et, geri dön. | Hareket ekseni sıfırlanır. Yeni giriş olmadan yürüyüş sürmez. |
| T07 | Piksel, 3B perspektif ve 3B yan kamera arasında geç. | Konum, hedef, saat ve seçilen kişinin kimliği korunur. Eski sahne geride kalmaz. |
| T08 | 390 × 844, 619 × 550, 844 × 390, 1366 × 768 ve 1920 × 1080’de en uzun paneli aç. | Son seçenek, geri dönüş ve kayıt uyarısı erişilebilir. Yatay taşma veya çakışan hedef yoktur. |
| T09 | Müzik, ortam, konuşma, geri bildirim ve genel sesi ayrı dene. Üç kez sekme değiştir. | Sesler katlanmaz. Sessizde trafik yönü ve işlem sonucu okunabilir. |
| T10 | 15 sn ısınma sonrası aynı yoğun rotada üç kez 60 sn ölç. | Aşağıdaki performans hedeflerini görünüm ve cihaz başına raporla. |
| T11 | İzole paket önizlemesinde `trashcan` model yüklemesini kesip geri getir. | Yedek çizimle oyun sürer. Sonraki başarılı yüklemede kayıt korunur. |
| T12 | Önceki paket → aday → önceki paket sırasını kayıt kopyasıyla dene. | İki Tekir dalı, çanta ve eski kayıtlar okunur. Uyumsuzlukta yazma yapmadan geri dönülür. |
| T13 | Her iki yönde, yürüyüş ve koşuda, kuru ve yağışlı havada bir yayanın yanından geç. | Kaldırımda ani yükselme, kimlik değişimi veya örtülme sonrası kaybolma yoktur. |
| T14 | Geçitte araç yaklaşırken ve cadde ucunda yaya dönerken izle. | Temas gölgesi doğru zeminde kalır. Geçitte konuşma açılmaz. Aynı yöndeki yayalar aralarını korur. |
| T15 | Üç Tekir durumunda ilk durakta E, dokunma ve haritayı dene. | Lale ve sefer erişimi çakışmaz. İptalde kesinti olmaz. Bilet yalnız bir kez düşer. |
| T16 | Ret ve kabulden sonra aynı kişiyi H ile yeniden seç. | İkinci istek kapalı, tarif açık. Paylaşım bir öğün tüketir. Yeni sabah iki hak yenilenir. |
| T17 | Paketi son geçerli dakikada ve bir dakika sonra almayı ve teslim etmeyi dene. | Süre ve engel açıklaması doğru. Ödül ve güven yalnız bir kez işlenir. |
| T18 | 21.57, 21.58 ve 21.59’da iki dakikalık isteği tekrarla. | Önerilen kuralda 21.59 engellenir. 21.58 sonucu gecede görünür. Kayıt dönüşünde çoğalma olmaz. |
| T19 | Sabah barınakta iş sor, çalış, akşam geri dön. | Tahmini varış ve kapı şartları yola çıkmadan anlaşılır. Vazgeçme etkin hedefi bozmaz. |

## Çalıştırma ve yayın kontrolü

Aşağıdaki komutları proje kökünde, mevcut FastAPI önizlemesi açıkken kullan. Testler tarayıcı başlatmaz.

```powershell
$env:PREVIEW_URL = 'http://127.0.0.1:8000'
npm.cmd test
python -B -m unittest test_api_smoke test_static_assets
```

Sonraki kaynak değişikliğinde önce `npm run build` ile [paket komutunu](../package.json) çalıştır. Üretilen sürüm ile açılan sayfadaki `game-release` değerini eşleştir. Görsel doğrulamada yalnız AgentRelay kullan. `browser_navigate` ve `browser_snapshot` ile doğru sayfa ve durumu kontrol et. `browser_screenshot` ile görüntüyü incele. `browser_diagnostics` ile istisnaları ve başarısız istekleri denetle.

**Performans hedefleri** · Her tur için kare aralıklarının 95. yüzdeliğini al. Üç sonucun ortancasını raporla. Masaüstünde 16,7 ms, mobilde 33,3 ms başlangıç hedefi kullan. En az 50 etkileşimde ilk geri bildirim için 95. yüzdelik 100 ms altında olsun. On gidiş dönüşten sonra canlı doku ve geometri sayısının sürekli artmadığını kontrol et. Bunlar ölçülmüş sonuçlar değildir.

- [ ] Test kaydında sürüm, cihaz, tarayıcı, ekran, piksel oranı, giriş türü, kamera, konum, saat, beklenen ve gözlenen davranış var.
- [ ] İlerlemeyi engelleyen kayıp karakter, erişilemeyen eylem ve kayıt kaybı kalmadı. T13–T18 yeniden sınandı.
- [ ] Zorunlu JS, CSS, yazı ve model dosyaları dolu. Normal kullanımda konsol, WebGL ve ağ hatası yok. Kasıtlı kesinti deneyi ayrı raporlandı.
- [ ] Önceki uyumlu paket ayrı dizinde doğrulandı. Gerçek oyuncu kaydı üzerine deneme yapılmadı. Kanıtlarda ham kayıt ve çağrı yığını yok.
- [ ] Yayın kararı verilirse ilk 30 dakikada temiz açılış, kayıt dönüşü ve durak rotası tekrarlandı. Kritik kayıpta dağıtım durduruldu ve uyumu doğrulanmış pakete dönüldü.
