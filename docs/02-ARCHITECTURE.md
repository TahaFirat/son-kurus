# Son Kuruş · Teknik mimari ve API sözleşmesi

**T-03 · 13 Aralık 2026 · LOCKED · Ana oyun · `1.0.0-c14525889ef95f67`**

[Oyun özeti](01-RESEARCH.md) · [Tasarım](03-DESIGN-SPEC.md) · [Doğrulama](04-ROADMAP.md)

Bu belge mevcut kodu tarif eder. Bu teslimde HTTP rotası, kayıt şeması veya çalışma zamanı davranışı değişmedi.

## Çalışan uygulamanın sınırları

[Kaynak HTML](../index.html), `#stage` sahnesini, `#app` arayüzünü ve `#notice` bildirimini kurar. [Vite](../vite.config.ts) geliştirmede [src/main.ts](../src/main.ts) ve [ui.css](../src/styles/ui.css) dosyalarını işler. Derlenmiş ana sayfa `./assets/game.js` ve adı içerik özetini taşıyan CSS dosyasını yükler. `sokakta-hayatta-kalma.html` ayrı bir derleme girdisidir.

```mermaid
flowchart LR
    HTML["index.html"] --> Main["main.ts · frame"]
    Main --> UI["UIManager"]
    UI -->|"Girdi ve seçim"| G["GameEngine"]
    G <-->|"run, meta"| S["SaveManager"]
    S <--> LS["localStorage"]
    Data["StreetLayout + GameContent"] --> G
    G --> Life["StreetLife + Traffic"]
    G -->|"Oyun durumu"| UI
    UI --> N["Notebook + Dialogue"]
    G -->|"Durum ve sokak"| P["PixelStreet"]
    G -->|"Durum ve sokak"| D["Scene25D"]
    Main -->|"enable3D"| D
    Main --> A["ProceduralAudio"]
    Main --> X["window.__GAME_DEBUG__"]
```

Oklar çalışma anındaki veri akışını gösterir. [GameEngine](../src/core/GameEngine.ts) konum, zaman ve etkileşimler için belirleyicidir. Ana haritanın mahalleleri [StreetLayout](../src/data/StreetLayout.ts) içindedir. [GameContent](../src/data/GameContent.ts) işletme, geçmiş, beceri, eşya ve olay dizilerini sağlar. [Notebook](../src/ui/Notebook.ts) üç görev satırını doğrudan oyun durumundan üretir. `WorldData.ts` içindeki diğer mahalle adlarını bu rotaya taşımayın.

## Bir karenin sırası

1. `frame(now)` bir sonraki kareyi planlar. Gizli belgede işlem yapmaz. Geçen süreyi saniyeye çevirir ve 0–0,05 aralığıyla sınırlar. [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame) ekran yenileme sıklığının değişebildiğini ve arka planda çağrıların durabildiğini açıklar.
2. [UIManager](../src/ui/UIManager.ts) girişleri okur. Ana döngü ses tercihlerini, konuşma durumunu, yağışı ve kaliteyi eşler. `engine.tick(dt)` sonlu pozitif süreleri biriktirir. Simülasyon `1/60` saniyelik adımlar kullanır. Durum değişirse kalan birikim temizlenir.
3. `PLAYING` içinde elle yön verme otomatik yürüyüşü keser. Motor hedefi, yükü, zemini ve dayanıklılığı hesaba katar. Konum `[-5, 353]` aralığındadır. Normal üst hız 4,6, koşu üst hızı 7,3 birim/sn. Koşu için dayanıklılık 12’nin üzerinde olmalı.
4. Serbest yürüyüşte `advance(dt/60)` çağrılır. Kesintisiz 60 saniyelik simülasyon bir oyun dakikasıdır. İş, seyahat ve konuşma kendi sürelerini ekler. Trafik adımından ve otobüs eşlemesinden sonra `street.update` yayaları ve kedileri ilerletir. `MINIGAME` kendi sayacını kullanır. Açık sohbet sırasında normal yürüyüş durur.
5. [ProceduralAudio](../src/audio/ProceduralAudio.ts) trafiği günceller. Etkin sahne çizilir, `ui.update()` görünür metinleri yeniler. Odak kaybı girişi sıfırlar. Sekme gizlenirken `checkpoint()` uygun durumları kaydeder. Sayfa kapanırken sahne ve ses kaynakları bırakılır.

## Durumlar ve eylem sözleşmesi

| Durum | Giriş ve kalıcılık |
|---|---|
| `MENU`, `ORIGIN_SELECT`, `STORIES`, `SETTINGS` | `start(origin)` yalnız 0–3 tamsayılarını kabul eder. `resume()` geçerli kaydı kopyalar. Bu menüler oyun kaydının üstüne yazmaz. |
| `PLAYING` | `go('PLAYING')` hareketi temizler, bloğu ziyaret edildi olarak işaretler ve kaydeder. Serbest oyunda yaklaşık 10 simülasyon saniyesinde bir otomatik kayıt alınır. |
| `BUILDING_MODAL` | `panel` bina, yaya, Lale, durak veya başka bir konu seçer. Bir sohbeti açmak tek başına yardım hakkı tüketmez. |
| `PAUSED`, `BAG`, `SKILLS` | Harita ve günlük `PAUSED` altında `Notebook.page` ile ayrılır. Çanta ve yetenekler ayrı durumlardır. |
| `MINIGAME` | Müzik `type=0` için 12 sn, onarım `type=9..12` için 8 sn. Aktif denemede süre, isabet ve seri kayda girer. |
| `NIGHT_EVENT`, `DAY_SUMMARY` | 22.00’de gece seçimi açılır. Barınakta erken dinlenme doğrudan özete gidebilir. Özet saat 23.00, sonraki sabah 06.00. |
| `GAME_OVER`, `VICTORY` | `finish` meta ilerlemeyi saklar ve aktif yolculuk kaydını kaldırır. |

`Action = [string, () => void, string?]` sırasıyla etiket, işlem ve varsa engel açıklamasıdır. `nearby()` eski konum, nesne, durum veya sürümden kalan çağrıları eler. `choices()` içindeki genel eylem üreticisi engeli ve `revision` değerini denetler. Gece kartlarındaki `Choice = [string, number, number, number, number]` etiket, umut, sıcaklık, para ve evrak değişimlerini taşır. Yaya işlemleri ayrıca kendi panelini ve kişi kimliğini doğrular.

### Yaya ve ulaşım

| Çağrı | Girdi, karar ve etki |
|---|---|
| `requestHelp(id?: number)` | Kimlik verilmezse `StreetLife.closest` yardım istenmemiş en yakın uygun yayayı arar. Geçitteki kişi elenir. 3,2 birimden uzakta takip başlar. Takipte mesafe 2’nin altına düşünce aynı kimlikle konuşma açılır. |
| `askFor(kind: 'money' \| 'food')` | `aid` panelinde, 22.00 öncesinde, aynı kaldırımda ve menzildeki kişi için çalışır. Ret dahil geçerli yanıtta `asked[id]` işaretlenir. Para veya yiyecek en çok bir kez eklenir. |
| `shareFood()` | `bag[0..2]` içindeki ilk dolu yuvadan bir adet düşer. `shared[id]` işaretlenir. `asked[id]` değişmez. |
| `askDirections(kind: number)` | `aidDirections` içinde 0–6 tamsayısı bekler. `place(i,seed)` ile eşleşen en yakın blok `target` olur. Tarif, yürüyüşü kendiliğinden başlatmaz. |
| `finishConversation` | Yanıtı ve sonuç metnini hazırlar, aktif saatle günlüğe yazar, `aidResult` paneline geçer, süreyi ilerletir ve kaydeder. Saat 22.00’ye ulaşırsa geceye geçişi de kontrol et. |
| `ride(zone: number)` | Haritada veya durak panelinde farklı iki geçerli durak, yeterli para ve 22.00’yi geçmeyen varış gerekir. Ücret ₺6. Süre, bekleme + 4 + blok farkının mutlak değerinin iki katıdır. |

Yardım kararı için `ticket = (seed × 37 + day × 61 + id × 73) % 101`. Eşik yiyecekte 64, parada 43. Yağış 5, itibar en fazla 10 ekler. Hızı 1,3’ten yüksek bir yaya 09.00 öncesinde veya 17.00 ile 19.00 arasında acele ediyorsa 17 düşülür. `ticket < eşik` kabul anlamına gelir. Yenileme günlük sayıyı değiştirmez. Saat ve hava eşik üzerinde etkilidir.

### Aynı sokağın iki çizim yolu

- [Traffic.ts](../src/graphics/Traffic.ts) içindeki `StreetLife` 36 yaya ve 6 kedi barındırır. `Traffic` 9 araçlık havuz kullanır. Yaya verisinde `x, dir, lane, crossing, depth, pace, phase, moving` bulunur. `lift` kedinin sıçrama alanıdır. Oyuncuya yaklaşmak beklemeyi kısaltabilir.
- [PixelStreet](../src/graphics/PixelStreet.ts) ayak çizgisini `ground + 5 + 4 × lane` üzerinden hesaplar. Geçitte `depth` ile ekranın altına doğru taşır. Sıralama önce ayak çizgisi, eşitlikte kimliktir. Oyuncu `ground + 12` hizasındadır. `walkerAt` görünür diziyi tersten tarar. [PixelScreen](../src/graphics/PixelScreen.ts) WebGL üzerinden de ölçekleme yapabilir.
- [Scene25D](../src/graphics/Scene25D.ts) dinamik yüklenir. Oyuncu `z=1,97`, yaya kaldırımda `z=0,38 + 0,82 × lane` hizasındadır. Yolda derinlik 9,39’a yaklaşır. `z > 3,52` durumunda kök yüksekliği −0,095 olur. [Resident.pose](../src/graphics/Resident.ts) uzuvları oynatır. [ContactShadows](../src/graphics/ContactShadows.ts) gölge eşiği 3,53 kullanır. Aradaki dar aralık geçit testinde ayrı izlenmeli.
- Başlangıç tercihi pikseldir. 3B başlatılamazsa veya bağlantı kesilirse oyun piksele döner. `debug.view` ve `debug.projection` ile görünümü ayır. `webglActive` tek başına yeterli değildir. `window.__GAME_DEBUG__.customers` çizilen yaya sayısıdır, tek kişinin görünürlük kanıtı için kimliğini de izlemek gerekir.

## Kayıt sözleşmesi

[SaveManager](../src/core/SaveManager.ts) tarayıcıdaki `localStorage` alanını `sonkurus.1.` önekiyle kullanır. Farklı portlar ayrı kayıt alanlarıdır. `run.version=3` şema sürümüdür. Paket kimliğinden bağımsızdır.

| Anahtar veya alan | Yorum |
|---|---|
| `run`, `backup` | Oyun anı ve başarılı yazımda tutulmaya çalışılan aynı anın kopyası. Yedek bir önceki günü garanti etmez. |
| `meta`, `notebook` | En iyi gün, zaferler, açılan hikâyeler, ses ve kalite tercihleri ile ayrı defter başlangıç değerleri. |
| `pixelMode`, `sideView`, `streetZoom`, `mix` | Görünüm, kamera, yakınlık ve ses kanalları. |
| `seed`, `origin`, `day`, `time`, `x` | Başlangıç değeri 1–99999. Süre dakika cinsinden, aktif günde 360–1320. Özet 1380. |
| `stats`, `bag`, `xp`, `relationships` | Beş ihtiyaç, 16 eşya, dört beceri ve yedi işletme türünün güveni. Dizi sırası içerik indekslerine bağlıdır. |
| `catDecision`, `delivery` | Tekir için 0 bekliyor, 1 durak, 2 kapı. Paket için −1 alınmadı, 0–6 kaynak işletme türü, −2 teslim edildi. |
| `visited`, `discovered`, `target` | 30 blok, 6 mahalle ve −1 veya 0–29 hedefi. UI blok numarasını bir artırarak gösterir. |
| `asked`, `shared`, `journal` | İki ayrı 36 kişilik günlük dizi ve sekiz satırlık olay geçmişi. Sabah temizlenir. |

`read` 262.144 karakteri aşan veriyi yüklemez. Şablon alanlarını, dizileri, sonlu sayıları ve metinleri denetler. Eski kayıtlarda eksik yardım alanlarını tamamlar. Desteklenen 7 ve 14 blokluk geçmişleri genişletir. `validRun` ayrıca konumu, süreyi, sayaçları ve mini oyun tutarlılığını sınar. Okunamayan kayıtta ana menüden yeniden okuma ve geçerliyse yedeği yükleme seçenekleri vardır. Başarısız yazım bellekte bekler. `retryWrites()` tekrar dener. Sekme kapandıktan sonra bellek kuyruğunun kalıcılığı yoktur.

`resume()` kayıtlı oyuncuyu kopyalayıp `StreetLife` ve `Traffic` nesnelerini yeniden oluşturur. Durum önceliği gün özeti, gece, mini oyun, ardından serbest oyundur. Yaya koordinatı, yürüyüş hedefinin takibi ve açık konuşma paneli yeniden kurulmaz. Haritadaki `p.target` kalır.

## HTTP ve dağıtım

[app.py](../app.py) yalnız `127.0.0.1` üzerinde dinler. `PORT` varsayılanı 8000’dir. Oyun kaydı için sunucuya yazma rotası yoktur.

| Yöntem ve yol | Beklenen yanıt |
|---|---|
| `GET /api/health` | `200` · `application/json; charset=utf-8` · `{"ok":true}`. Sayfanın hazır olduğunu ayrıca sınayın. |
| `GET` veya `HEAD` ile `/`, `/index.html`, `/sokakta-hayatta-kalma.html` | `dist` içinden HTML. Giriş eksik veya boşsa `503 BUILD_REQUIRED`. |
| `/assets/*` ve `/public/*` | İlki sırayla `dist/assets` ve `public/assets` içinde arar. İkincisi `public` kökünü kullanır. JS, CSS, GLB ve HDR için sırasıyla `application/javascript`, `text/css`, `model/gltf-binary` ve `image/vnd.radiance` döner. |
| `POST /api/health` | `405 METHOD_NOT_ALLOWED` ve `Allow: GET`. |
| `GET /api/missing` | `404` · `{"error":{"code":"NOT_FOUND","message":"Kaynak bulunamadı."}}` |

Hata yanıtlarında `no-store` ve `nosniff` kullanılır. Diğer tanımlı kodlar `422 INVALID_REQUEST` ve `500 INTERNAL_ERROR`. Test kayıtlarına ham depolama içeriği veya hata yığını eklemeyin. Vite önizlemesi sağlık rotasını taklit eder. Statik dosya ve hata testlerini [gerçek ASGI uygulamasında](../test_api_smoke.py) çalıştırın.
