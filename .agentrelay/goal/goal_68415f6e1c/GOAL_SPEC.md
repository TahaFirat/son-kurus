# Goal Specification (goal_68415f6e1c)
## User Goal
uygula
## PRD Items (4)
- [ ] G-01: İlk Gece (sohbet-planı)
- [ ] G-02: Mahalle (sohbet-planı)
- [ ] G-03: Kış Geliyor (sohbet-planı)
- [ ] G-04: Yeni Bir Hayat (sohbet-planı)

## Discovered Project Plans
📋 İLGİLİ PROJE PLAN & SPESİFİKASYON BELGELERİ (4 dosya):
KATI UYGULAMA KURALI: Plan belgelerini SADECE özetleme veya .md dosyalarını baştan yazma — plandaki mimariyi, görselleri, sistemleri ve özellikleri GERÇEK ÇALIŞAN KAYNAK KODU olarak diske uygula!

--- PLAN DOSYASI: docs/01-RESEARCH.md (özet — detay için ctx_search veya dosyayı oku) ---
# Son Kuruş · Araştırma ve oyun vizyonu

**T-02 · 13 Aralık 2026 · Ana oyun · İncelenen paket `1.0.0-c14525889ef95f67`**

[Motor ve kayıt](02-ARCHITECTURE.md) · [Ekranlar ve hareket](03-DESIGN-SPEC.md) · [Öncelikler ve test sonuçları](04-ROADMAP.md)

## Başka bir sohbete aktarılacak özet

> Son Kuruş, sokakta yaşayan bir insanın yeniden bir oda kiralamaya çalıştığı tek oyunculu bir hayatta kalma oyunu. İskele’de saat 06.00’da başlıyorum. Altı mahallede yürüyebiliyor, otobüse binebiliyor, çalışabiliyor, hurda toplayıp eşya onarabiliyorum. Bir yandan açlık, hijyen, umut, sıcaklık ve dayanıklılığı yönetiyorum. Emlakçıdan anahtarı almak için ₺1.500, 100 evrak ve düzenli iş ya da 5. seviye zanaat gerekiyor. Umut sıfıra düşerse yolculuk sona eriyor.
>
> İlk kapıda Çiçekçi Lale, Tekir’i arıyor. Verdiğim yanıt Lale’nin yerini ve görev günlüğünü değiştiriyor. H ile bir yayaya yaklaşıp bozuk para veya yiyecek isteyebiliyor, yemek paylaşabiliyor ya da yol sorabiliyorum. Yaya reddedebilir. Aynı kişiden o gün tekrar yardım isteyemiyorum. İşletmelerin güveni ve yaya başına günlük haklar ayrı tutuluyor.
>
> Varsayılan görünüm piksel sanatı. 3B sokakta perspektif ve yandan kamera var. Önceliğim yanımdan geçen kişinin sıçramadan, kaybolmadan ve kimliği değişmeden yoluna devam etmesi. İkinci önceliğim aynı noktadaki insan ve mekân eylemlerine hem klavye hem dokunmayla erişmek. Yeni Markdown metnini bunlarla karşılaştır. Çalışan davranışları, yeniden üretilebilen sorunları ve yeni önerileri ayır. Her yeni etkileşim için süreyi, sonucu, vazgeçme yolunu ve kayıttan dönünce ne olacağını belirt.

Bu inceleme [ana menüden](../index.html) açılan **Son Kuruş** için. Menüdeki [Sokakta Hayatta Kalma](../sokakta-hayatta-kalma.html) ayrı bir girişe ve [ayrı belgelere](sokakta-hayatta-kalma/README.md) sahip. Aşağıdaki rakamlar oyun içi kurallardır.

## Bir sabahın oynanış kaydı

AgentRelay panelinde 619 × 550 boyutunda, ayrı bir yerel adreste ve boş kayıtla denendi. Bu örnekte ilk işletme fırındı. Dükkânların sırasını yeni oyunun başlangıç değeri belirliyor.

| Saat | Ne yaptım? | Ekranda ne değişti? |
|---|---|---|
| 06.00 | Menüde Boşluk ile hızlı başladım. | İskele 1. blokta ₺60, 8 evrak ve 70 umutla başladım. İlk kayıt oluştu. |
| 06.00 | İlk kapıda Lale’ye Tekir’in durağın altında olduğunu söyledim. | Defter, Lale’nin ilk kapının solundaki durakta olduğunu yazdı. Kapı eylemi fırına döndü. |
| 06.02 | Sevgi’den yiyecek istedim. | Sevgi yanında yiyecek olmadığını söyledi. İki dakika geçti. Sayfayı yenileyip devam ettiğimde Lale’nin kararı ve Sevgi’nin cevabı günlükteydi. |
| 06.20 | Haritada İskele’nin 4. bloğuna giden seferi seçtim. | Sekiz dakika bekleme ve on dakika yolculuk sonunda ₺54 kaldı. Durak ile işletme aynı bloktaydı. |
| 06.21 | Mola ekranından 3B sokağa ve yan kameraya geçtim. Ferhat’a barınağı sordum. | İkinci blok işaretlendi. “Tarif edilen yere yürü” beni 24 metre soldaki kapıya götürdü. |
| 06.21 | Barınakta Nermin’le konuştum. | “Gecele ve çorba iç” kapalıydı. Giriş saatleri görünüyordu. Sabah saçağın altında bekleme seçeneği de vardı. |

**Bu rotanın gösterdiği tasarım fırsatı** barınağa erken gelen oyuncuya gününü planlaması için yardım etmek. Nermin zaten saati söylüyor. Yakındaki açık bir iş ve dönüş süresi önerisi oyuncunun bir sonraki kararını kolaylaştırabilir. Bu öneri henüz uygulanmadı.

## Mevcut oyun döngüsü

[Oyun içeriği](../src/data/GameContent.ts), [sokak düzeni](../src/data/StreetLayout.ts) ve [oyun motoru](../src/core/GameEngine.ts) aşağıdaki kuralları tanımlıyor. Her dal canlı oturumda oynanmadı.

| Başlangıç | Yeni profilde verilenler | İlk gün için anlamı |
|---|---|---|
| İflas Eden Tamirci | ₺60, alet çantası | Zanaat deneyimi %25 fazla. İlk üç gün umut en fazla 80. |
| Eski Sokak Müzisyeni | ₺30, kırık gitar | Onarımdan sonra bahşiş avantajı var. Soğukta daha hızlı ısı kaybediyor. |
| Kentsel Dönüşümzede | ₺30, termos, battaniye, 25 evrak | İş başvurularında evrak eşiği 10 puan düşük. |
| Mevsimlik İşçi | ₺30, tam dayanıklılık, 0 evrak | Temel yevmiye ₺225. Evrak ilerlemesi daha yavaş. |

Önceki yolculukların en iyi gün sayısı başlangıç parasına en çok ₺50 ekleyebilir. Daha önce kazanmış oyuncu ayrıca çorba alır. Karşılaştırmalı denemelerde aynı geçmişi kullan.

- **Yolunu bul.** İskele, Çarşı, Hanlar, Atölyeler, Yokuş ve Son Durak toplam 30 blok ve 12 durak içeriyor. Haritada blok seçmek yürüyüşü başlatıyor. “Bin” ayrı bir işlem ve ₺6 tutuyor.
- **Bugünü çıkar.** Simit, ekmek ve çorbayı fırından alabilir, tepsi taşıyabilir, hurda satabilir veya bir esnafın paketini götürebilirsin. Yağış, kıyafetlerin ıslaklığı, yük ve hastalık yolculuğu etkiliyor. Ateş, bank, saçak ve klinik farklı ihtiyaçlara karşılık veriyor.
- **Yarını hazırla.** Kütüphane evrak kazandırıyor. İş ofisinde yevmiye, düzenli iş ve vardiya seçenekleri var. Bir başka yol da parça toplayıp onarım yaparak zanaatta ustalaşmak. İşletme türüne göre güven artıyor. Örneğin fırın güveni 3 olduğunda ürün başına ₺2 indirim uygulanıyor.
- **Geceyi geçir.** Barınak 17.00’de açılıyor ve 21.00’de giriş kapanıyor. Köpek kabulü ve hijyen denetimi gibi şartları kontrol et. Dışarıda 22.00’ye kalırsan bir gece olayı başlıyor. 24 hikâye kartı var. İlk günlerde bir öğün paylaşıp köpekle dost olabilirsin.
- **Sonucu gör.** Gün özeti gelir, gider, güven ve son olayları gösteriyor. Ertesi sabah yeni bir paket işi ve yeni yardım hakları açılıyor. Anahtar teslimi veya umut kaybı o yolculuğu sonlandırıyor.

## Yaya neyi hatırlıyor?

| Oyuncunun eylemi | Bedel ve sonuç | Sınır |
|---|---|---|
| Para veya yiyecek iste | 2 dakika. Kabul edilirse ₺3–12 ya da bir simit veya ekmek. Ret de zaman alır. | İki istek aynı günlük hakkı paylaşır. Retten sonra diğer istek de kapanır. |
| Elindeki yiyeceği paylaş | 2 dakika. Önce simit, sonra ekmek, sonra çorba sırasıyla eldeki ilk öğün gider. Umut 3 puana kadar artar. | Ayrı bir günlük hak. Paylaşmak yardım talebini tüketmez. |
| Yol sor | 1 dakika. Seçilen işletme türünün en yakın kapısı haritada işaretlenir. | Yardım hakkı harcanmaz. Haritanın tek etkin hedefi değişir. |

Günlük kayıt kişi kimliğine bağlı. Yayaların konumları kayıt açılırken yeniden kuruluyor. Kalıcı bir dostluk geçmişi veya kişiden kişiye aktarılan haberler mevcut kuralların dışında. Ayrıca **H** o gün yardım istenmiş kişiyi atlıyor. Piksel görünümünde kişiyi doğrudan seçmek yeniden konuşmanın bir yolu.

## Benzer oyunlardan alınan kararlar

13 Aralık 2026’da incelenen mağaza açıklamaları, geliştiricilerin anlattığı oyun mekaniklerini gösteriyor. Satış tahmini veya oyuncu araştırması sonucu çıkarmak için kullanılmadı.

| Kaynak | İlgili mekanik | Son Kuruş için öneri ve ölçüm |
|---|---|---|
| [CHANGE – A Homeless Survival Experience](https://store.steampowered.com/app/926140/CHANGE_A_Homeless_Survival_Experience/) | Değişken şehir düzeni, barınma seçenekleri, itibar ve dostluklar. | İlk işletme değişse bile Lale’ye ulaşılabilsin. Farklı başlang

--- PLAN DOSYASI: docs/02-ARCHITECTURE.md (özet — detay için ctx_search veya dosyayı oku) ---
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
- [PixelStreet](../src/graphics/PixelStreet.ts) ayak çizgisini `ground + 5 + 4 × lane` üzerinden hesaplar. Geçitte `depth` ile ekranın altına doğru taşır. Sıralama önce ayak çizgisi, eşitlikte kimliktir. Oyuncu `ground + 12` hizasındadır. `walkerAt` görünür diziyi tersten tarar. [PixelScreen](../src/graphi

--- PLAN DOSYASI: docs/03-DESIGN-SPEC.md (özet — detay için ctx_search veya dosyayı oku) ---
# Son Kuruş · Piksel arayüz, hareket ve etkileşim tasarımı

**T-04 · 13 Aralık 2026 · Ana oyun · `1.0.0-c14525889ef95f67`**

[Oyun özeti](01-RESEARCH.md) · [Teknik sözleşme](02-ARCHITECTURE.md) · [Kabul testleri](04-ROADMAP.md)

**Tasarım hedefi** · Bir yaya önümden geçerken ayaklarının kaldırımda kaldığını, hangi kişiye seslendiğimi ve kararımın bana neye mal olacağını anlayabilmeliyim.

“Mevcut” başlıkları kaynakta veya oturumda görülen davranışı anlatır. “Öneri” başlıkları sonraki uygulama için tasarım kararlarıdır.

## Mevcut ekranlar ve kontroller

| Amaç | Klavye | Ekran ve dokunma |
|---|---|---|
| Başlamak | Menüde odak bir düğmede değilken Boşluk veya E, geçerli kayda devam eder. Boş profilde tamirci ile başlar. | “Yeni Oyun” geçmiş seçimini açar. Mevcut ilerleme varsa üzerine yazma uyarısı önce gelir. |
| Yürümek ve koşmak | A/D veya yön tuşları. Shift ile koş. | Sokağa dokun, hareket kolunu kullan veya haritadan blok seç. Kolu sonuna kadar itmek koşma isteği verir. Sürüklemek kamerayı kaydırır. |
| Yakındaki yeri kullanmak | E veya Boşluk ilk çevre eylemini çalıştırır. | `#actions` içinde konuşma, inceleme, ısınma, dinlenme, tamir veya sefer eylemi çıkar. |
| Bir yayaya seslenmek | H uygun yaya arar. | `#ask` adı ya da “Birine yaklaş” metnini gösterir. Piksel görünümünde doğrudan yayaya da dokunulabilir. |
| Hedefi izlemek | M haritayı, J günlüğü açar. Aynı tuş ilgili sayfadan çıkar. | Haritada blok adı yürümeyi, “Bin” seferi başlatır. Yürürken `#walk` kalan metreyi ve “Dur” eylemini gösterir. |
| Durdurmak | Esc otomatik yürüyüşü keser. Normal oyunda molayı açar. | “Duraklat” üzerinden görünüm değişir, kaydedip menüye dönülebilir. |
| Yakınlığı değiştirmek | Artı, eksi ve 0. | `#zoomControls` içinde Uzak, Orta ve Yakın kademeleri bulunur. |

İlk kapıda Lale ile konuşmak için **Konuş · Çiçekçi Lale → Çiçekçi Lale · Tekir nerede? → yanıt** yolunu izle. İşletme başlığı başlangıca göre değişir. Harf harf gösterim açıksa metne veya cevaplara ilk dokunuş devam eden repliği tamamlayabilir. Ayarlardaki “Anında” metni tek seferde gösterir.

## Mevcut görsel dil

[ui.css](../src/styles/ui.css) içindeki renk ve yazı rollerini koru. [Dialogue](../src/ui/Dialogue.ts) portreleri ve [UIManager](../src/ui/UIManager.ts) simgeleri keskin kenarlı SVG kullanıyor. Piksel dokusunu simge, portre, çerçeve ve logoda sürdür. Karşılıkları ve uzun Türkçe metinleri sistem yazısıyla göster.

| Rol | Mevcut değer | Uygulama |
|---|---|---|
| Ana zemin ve panel | `--ink #151327`, `--surface #24223c` | Koyu dış çerçeve ve sabit panel başlığı |
| Düğme ve çizgi | `--blue #353552`, `--line #686484` | İkincil seçimler ve bölüm ayırıcılar |
| Metin | `--paper #fff1cd`, `--muted #c7c4d8` | Replik ve ikincil açıklama. Düz panelde sırasıyla yaklaşık 13,67 ve 9,00 kontrast oranı |
| Odak ve sonuç | `--mint #90e2c1` | 3 px odak halkası, 2 px boşluk. `#ask` üzerindeki `#203f46` zeminde yaklaşık 7,43 kontrast oranı |
| Vurgu ve hata | `--gold #ffcb70`, `--danger #ffa191` | Hedef ve hata vurgusu. Seçili düğmede fiilî dolgu `#ffca6d`, yazı `#311e2c` |
| Tipografi | `--logo` için Pixelify Sans, `--ui` için Segoe UI, system-ui, Arial, sans-serif | Kök 16 px ve 1,45 satır yüksekliği. Replik 1,04 rem. Saat ve bakiye sabit genişlikli rakamlar kullanır. |

Kontrast değerleri düz renklerin göreli parlaklığından hesaplandı. Yarı saydam yüzeyler, efektler ve gerçek ekran ayrıca incelenmeli. [WCAG 2.2 metin kontrastı](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) uyarınca normal metinde en az 4,5:1, büyük metinde 3:1 hedefle. Etkileşimler için proje hedefi [geliştirilmiş hedef boyutuna](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html) uygun 44 × 44 CSS pikselidir.

## Öneri · Aynı noktadaki eylemleri ayır

### Lale ile otobüs aynı durakta

**Mevcut sorun.** Tekir’in yeri söylenince ilk blokta `x < −3,6` için `site` değeri `stop` olur. Otobüs seçeneğinin açıldığı `x < −4,35` bölgesi bu aralığın içinde kalır. `#actions` şu an yalnız ilk eylemi gösterir. Haritadan binmek mümkündür.

**Önerilen davranış.** İki eylem de uygunsa ana düğmede “Durak seçenekleri” yazsın. E, Boşluk ve dokunma aynı küçük paneli açsın. Başlık “İskele · 1. blok” olsun. İlk açılışta seçim çalışmasın.

| Satır | İkinci satır | Seçim sonrası |
|---|---|---|
| Lale ile konuş | Tekir nerede? | Önceki karara ait replik açılır. Karar tekrar verilmez. |
| Otobüs seferleri | Bilet ₺6 · Bekleme 8 dk | Güncel bekleme gösterilir. Varış seçilene kadar ödeme alınmaz. |
| Sokağa dön | — | Başlangıç konumuna ve aynı düğmeye dönülür. |

Sekiz dakika 06.02 örneğidir. Görüntüdeki bilgi `busWait` üzerinden yenilenir. Tek uygun eylem varsa doğrudan açılır. Seferin geçerliliği son seçim anında tekrar denetlenir. Harita ve tabela aynı ücreti ve varış saatini göstermeli.

### Sevgi’den yardım istedikten sonra

**Mevcut sorun.** `closest` bugün yardım istenen kişiyi listeden çıkarır. Oysa o kişiyle yiyecek paylaşılabilir veya ona yol sorulabilir. Piksel görünümünde kişiye dokunmak kimliğini doğrudan seçer. 3B görünümde bu seçim yolu bağlı değildir.

**Önerilen davranış.** Konuşulabilir olmayı yardım hakkından ayır. H önce menzildeki konuşulabilir kişiyi seçsin. Yakında kimse yoksa “Birine yaklaş” eylemi seçtiği kişiyi yürüyüş bitene kadar korusun. Aynı uzaklıktaki kişiler arasında seçim sürekli değişmesin. Kişi geçide girdiyse yaklaşma iptal edilsin. Araya giren biri konuşmayı devralmasın.

| Durum | Gösterilecek metin | Kullanılabilir işlemler |
|---|---|---|
| İlk temas | “Sevgi ile konuş” | Para veya yiyecek iste, paylaş, yol sor, ayrıl |
| Yiyecek isteği reddedildi | “Sevgi bugün yardım edemedi. 2 dakika geçti.” | Sonucu oku ve sokağa dön. Para ve çanta değişmez. |
| Aynı gün yeniden konuşma | “Bugün Sevgi’den yardım istedin.” | Paylaşım hakkı açıksa öğünü adıyla göster. Yol tarifi ve ayrılma açık kalır. |
| Son öğünü paylaşma | “Son simidini paylaşacaksın. 2 dakika geçecek.” | Paylaş veya vazgeç. Vazgeçme saati ve çantayı değiştirmez. |
| Kişi geçide girdi | “Sevgi karşıya geçiyor. Kaldırımda tekrar konuşabilirsin.” | Yaklaşma kesilir. Günlük hak korunur. |

Son öğün uyarısı ve kişiye özgü yeni metinler öneridir. İlk konuşmada maddi durumla ilgili alaycı işaret, kırmızı ceza veya ret sesi kullanma. Oyuncunun bir kişiye yardım etmesi ertesi gün karşılık alacağını garanti etmemeli.

### Yola çıkmadan önce süreyi göster

- **Paket** · “Paketi al · 5 dk” altında “Teslimata en geç 21.50’de başla. Teslim 10 dk sürer.” yazsın. Mevcut kabul sınırı 21.45’ten öncedir. Önceki “Bugün 22.00’ye kadar” metni tek başına son işlem süresini gizliyor.
- **Barınak** · Saat 06.21’de “17.00’de açılır”, 20.59’da “Giriş 21.00’de kapanır”, 21.00’de “Bugün giriş kapandı” yazsın. Köpek veya hijyen engelini ayrı satıra koy.
- **Tarif** · “Barınak · İskele 2. blok · 24 m sola” ile “Tarif edilen yere yürü” birlikte görünsün. Mevcut hedef değişecekse önce açıkla. Varışta yür

--- PLAN DOSYASI: docs/04-ROADMAP.md (özet — detay için ctx_search veya dosyayı oku) ---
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
