# Goal Specification (goal_523e356fc5)
## User Goal
`docs/01-RESEARCH.md` — Araştırma ve görsel yön: Şehir coğrafyasının kapsamını, görsel hedefi ve referans kaynaklarını netleştirmek. Önerilen yön, mevcut oyunun piksel kimliğini koruyan, daha zengin ve tutarlı bir 2.5D sunum. Gerçek harita verisi kullanılırsa kaynak ve lisans koşullarını belgelemek.
`docs/02-ARCHITECTURE.md` — Mevcut teknik durum: Aktif çizim yollarını, ortak oyun durumunu, blok/durak düzenini ve kullanılmayan görünen eski bileşenleri güncel kaynak koda göre tarif etmek. Kilitli API kontratını değiştirmemek.
`docs/03-DESIGN-SPEC.md` — Görsel ve harita spesifikasyonu: Semt siluetleri, sokak genişliği, kaldırım ve kavşak okunaklılığı, tabelalar, ışık, yağmur, zemin yansımaları, karakter/araç animasyonları ve arayüzün sahneyle ilişkisini tanımlamak. Mobilde 390 px genişlikten başlayarak okunabilirlik ve dokunma hedeflerini belirtmek.
`docs/04-ROADMAP.md` — Aşamalar ve kabul ölçütleri: Önce mevcut sahne için görsel temel ölçümü; sonra harita blok taslağı, görsel iyileştirme, hareket/hava efektleri ve son olarak performans/uyumluluk doğrulaması. Kare hızı ve ekran boyutu hedeflerini ölçülmüş sonuç değil, sonraki doğrulama ölçütleri olarak yazmak.
tum bu md leri uyguklar mısın
## PRD Items (6)
- [ ] G-01: Sürüm kimliği, hedef cihazlar, desteklenen görünümler ve test edilen paket eşleşiyor. (docs/04-ROADMAP.md)
- [ ] G-02: Her testin sonucu, ortamı, beklenen ve gözlenen davranışı, kanıtı ve sorumlusu kayıtlı. Engelli ve kapsam dışı testlerin gerekçesi (docs/04-ROADMAP.md)
- [ ] G-03: Açılışı veya ilerlemeyi durduran, kayıt kaybettiren ya da zorunlu kontrolleri erişilemez kılan açık hata yok. (docs/04-ROADMAP.md)
- [ ] G-04: Dağıtım adresinde temiz yükleme ve yenileme çalışıyor. Zorunlu kaynaklarda eksik dosya, boş yanıt veya yanlış içerik türü yok. (docs/04-ROADMAP.md)
- [ ] G-05: Hata ekranları ve test kanıtları gizli anahtar, ham oyuncu kaydı veya çağrı yığını içermiyor. (docs/04-ROADMAP.md)
- [ ] G-06: Geri dönüş paketi, kayıt uyumluluğu, karar sorumlusu (docs/04-ROADMAP.md)

## Discovered Project Plans
📋 PROJEDE KEŞFEDİLEN MİMARİ PLAN & SPESİFİKASYON BELGELERİ (5 dosya):
KATI UYGULAMA KURALI: Aşağıdaki plan belgeleri daha önce hazırlandı. Şimdi bu planları SADECE ANLATMA veya .md dosyalarını tekrar yazma — plandaki tüm mimariyi, bileşenleri, uç noktaları ve özellikleri GERÇEK ÇALIŞAN KAYNAK KODU olarak diske uygula!

--- PLAN DOSYASI: docs/01-RESEARCH.md (özet — detay için read_file kullan) ---
# Oyunun bugünkü hali ve ürün vizyonu

**13 Aralık 2026 · T-02 · Araştırma ve karar notu**

## Başka bir sohbete aktarılacak kısa özet

> Elimde mahalleleri, sokakları ve karakterlerle karşılaşmaları konu alan bir oyun projesi var. Proje haritasında oyun durumunu ve eylemleri yöneten bir çekirdek, yer ve saat işlevleri, seçimler, eşya ve görev tanımları, diyalog ekranı, defter ve kayıt işlemleri görünüyor. Görsel tarafta piksel sokak görünümü, 2.5B sahne ve 3B görünümü etkinleştirmeye yönelik bir giriş noktası var. Trafik, kalabalık, hava durumu ve ses için de ayrı bileşenler bulunuyor.
>
> Ekip piksel estetiğini koruyarak araç seslerini ve kedilerin çevreye verdiği tepkileri geliştirmeyi planlıyor. Kedinin oyuncu karakteri olup olmadığı, hangi görünümün açılışta çalıştığı ve görevlerin kayıttan devam edilebildiği henüz doğrulanmadı. Önerdiğim yön, oyuncunun bir mahalleliyi dinleyip karar vermesi ve aynı sokağa döndüğünde kararının izini görebilmesi. Göndereceğim yeni Markdown dosyasını bu özetle karşılaştır. Her isteği mevcut bileşen, doğrulanması gereken davranış veya yeni özellik olarak sınıflandır.

## Bugün ne biliyoruz?

Bu değerlendirme, paylaşılan AST sembol haritasına ve ekip devir notuna dayanıyor. Sembol haritası kodda hangi yapıların tanımlandığını gösterir. Bir oyuncunun baştan sona hangi adımları tamamlayabildiğini göstermek için oynanış kaydı gerekir. Aşağıdaki son sütun bu ayrımı korur.

| Alan | Haritada görülen dayanak | Oynarken yanıtlanacak soru |
|---|---|---|
| Oyun akışı | `GameEngine.ts` içinde `State`, `Action`, `fresh()`, `place()`, `clock()`, `validRun()` | Yeni oyunda nerede başlıyoruz ve hangi eylem saati ilerletiyor? |
| İçerik | `GameContent.ts` içinde `Choice`, `WorldData.ts` içinde `Neighborhood`, `ItemDefinition`, `Quest`, `QuestStep` | İlk seçim bir görev adımını, eşyayı veya sonraki konuşmayı değiştiriyor mu? |
| Oyuncuya bilgi verme | `Dialogue.ts` içinde `portrait()` ve `dialogue()`, ayrıca `Notebook` ve `UIManager` | Konuşma kapanınca oyuncu bir sonraki adımı nereden öğreniyor? |
| Kayıt | `SaveManager.ts` içinde `read()`, `write()`, `restore()` | Yeniden açılışta konum, seçim ve görev hangi noktadan sürüyor? |
| Görünüm | `PixelStreet`, `PixelScreen`, `StreetView`, `Scene25D` ve `main.ts` içinde `enable3D()` | İlk karede hangi görünüm var? Oyuncu görünümü değiştirebiliyor mu? |
| Sokak yaşamı | `District`, `Traffic`, `Crowd`, `ActorRig`, `WeatherSystem`, `ProceduralAudio` | Trafik ve hava koşulları oyuncunun kararını etkiliyor mu, yoksa yalnızca atmosfer mi sağlıyor? |

**Kapsam sınırı.** Ekip notunda fiziksel dünya, motor, lastik ve fren sesleri ile eklemli kedi animasyonları hedef olarak geçiyor. Bunların teslim durumu açık. Envanterde mutfak ve restoran modellerinin bulunması da oyunda yemek hazırlama veya servis döngüsü olduğunu kanıtlamıyor.

## Pazar ve rakipler

Karşılaştırma için üç farklı oyuncu motivasyonu seçildi. Kaynaklar geliştiricilerin oyunlarını nasıl sunduğunu anlatıyor. Bu örneklemden satış hacmi, Türkiye pazar payı veya oyuncuların ödeme isteği çıkarılamaz.

| Oyun ve kaynak | Kaynağın öne çıkardığı deneyim | Bu proje için çıkarım |
|---|---|---|
| [Little Kitty, Big City – resmî site](https://www.littlekittybigcity.com/) | Kaybolan kedi eve dönme hedefini erteleyip şehri gezebiliyor, arkadaş edinebiliyor ve yaramazlık yapabiliyor. | Serbest keşfin yanında hatırlanabilir bir ana amaç sun. Yan sokağa sapan oyuncunun hedefini yardımsız bulup bulamadığını izle. |
| [A Street Cat’s Tale – Steam](https://store.steampowered.com/app/1140570/A_Street_Cats_Tale/) | Yavru kedi yiyecek arıyor. Karakterlerle kurulan yakınlık farklı sonlara yol açıyor. | Zaman baskısı ve ilişkiler ayrı tasarım kararları. Önce oyuncunun bir konuşmanın sonucunu fark edip etmediğini ölç. |
| [Night in the Woods – Steam](https://store.steampowered.com/app/481510/night_in_the_woods/) | Eve dönüş, değişmiş bir kasaba ve eski arkadaşlarla yeniden bağ kurma üzerinden ilerleyen, keşif odaklı bir anlatı sunuyor. | Bir yere tekrar gitmeyi anlamlı kılan şey değişen bir insan veya konuşma olabilir. Aynı sokakta ikinci karşılaşmayı dene. |

İlk iki oyun, kedi merkezli bir yön seçilirse yakın karşılaştırma örnekleri. Üçüncüsü, ana karakterden bağımsız olarak mahalle anlatısını değerlendirmeye yarıyor. **Öncelikli kitle hipotezi**, kısa oturumlarda çevreyi tanımak ve ilişkilerin nasıl değiştiğini görmek isteyen oyuncular. Açlık, süre sınırı veya çoklu son beklentisini ayrıca araştırmak gerekir.

## Vizyon ve sınanabilir farklılaştırıcılar

**Oyuncunun ikinci ziyaretinde “Burada dün ne yaptığımı hatırlıyorlar” diyebilmesi** önerilen tasarım hedefi. Bunu sınamak için tek sokak, iki karşılaşma ve bir karar yeterli.

1. **Mahallede görülen sonuç.** Örnek sahnede bir esnaf kayıp bir kediyi arıyor. Oyuncu gördüğü yeri söylerse dönüşte esnaf orada arama yapıyor. Söylemezse dükkân önünde bekliyor. Her iki durumda da konuşma sahneyle tutarlı olmalı.
2. **Oyuncunun hatırlamasına yardım eden defter.** “Kedi bulundu” gibi erken bir sonuç yerine “Esnafa kediyi durakta gördüğümü söyledim” kaydı, bilinen son olayı ve gidilebilecek yeri birlikte anlatır.
3. **Okunabilir sokak hareketi.** Durağın tabelası ve esnafın silueti, araç geçerken de seçilebilmeli. Aynı ipucunun ses kapalıyken anlaşılması, çevre seslerinin anlatıya ne kattığını ayrı ölçmeyi sağlar.

Aşağıdaki akış önerilen denemeyi gösterir. Örnek esnaf, durak ve kedi görevi için mevcut içerik doğrulaması yoktur.

```mermaid
flowchart TD
    A["Esnafla konuş"] --> B{"Kedinin yerini söyle?"}
    B -->|Evet| C["Esnaf durağa gider"]
    B -->|Hayır| D["Esnaf dükkânda kalır"]
    C --> E["Deftere verilen yanıtı kaydet"]
    D --> E
    E --> F["Sokaktan ayrıl ve geri dön"]
    F --> G{"Oyuncu esnafın yerini açıklayabiliyor mu?"}
    G -->|Evet| H["Sonraki karşılaşmaya geç"]
    G -->|Hayır| I["Konuşmayı, defteri ve sahneyi karşılaştır"]
```

## Kullanıcı senaryoları

| Oyuncu ve ihtiyaç | Deneme | Başarı işareti |
|---|---|---|
| İlk kez oynayan kişi nereye gideceğini anlamak istiyor. | Açılıştan sonra yönlendirme yapmadan ilk konuşmayı ve seçimi gözle. | Oyuncu ilk iki dakika içinde kimin ne istediğini kendi sözleriyle anlatıyor. |
| Keşif meraklısı ana hedeften uzaklaşmak istiyor. | Konuşmadan sonra başka bir sokağa gitmesini ve geri dönmesini iste. | Oyuncu ilgili kişiyi buluyor ve yerini önceki kararıyla ilişkilendiriyor. |
| Oturumu yarıda kesen kişi kaldığı yeri hatırlamak istiyor. | Seçimden sonra kayıt alıp oyunu yeniden aç. Oyuncudan son yaptığı işi anlatmasını iste. | Defter ve sahne aynı sonucu gösteriyor. Oyuncu seçimi tekrarlamadan devam ediyor. |
| Sessiz ortamda oynayan kişi görsel ipuçlarına güveniyor. | Sesi kapatıp hareketli bir sokakta buluşma yerini arat. | Oyuncu yalnızca tabela, karakter ve konuşma üzerinden doğru yeri buluyor. |

İlk denemede beş kişiye aynı başlangıcı ver. Her biri için ilk konuşmaya kadar geçen süreyi, yardım gerekip gerekmediğini ve dönüşte yaptığı açıklamayı kaydet. Önerilen karar eşiği beş kişiden en az dördünün sonucu yardımsız açıklaması. Eşik karşılanmazsa önce seçimin anlaşılıp anlaşılmadığını, ardından sahnedeki değişimin fark edilip edilmediğini incele. Bu küçük deneme kullanılabilirlik sorunlarını bulmaya yarar.

## Teknik riskler ve karar önceliği

Riskler olası oyuncu etkisine göre sıralandı. Henüz gözlenmiş hata veya ölçülmüş performans sonucu yok.

| Öncelik | Risk ve oyuncuya etkisi | Hızlı doğrulama ve karar |
|---|---|---|
| 1 | Kayıt dönüşünde seçim kaybolursa oyuncu aynı işi tekrar yapar. | Her iki kararı ayrı kaydet. Yeniden açılışta konum, görev adımı, defter ve karakter tepkisini karşılaştır. Bir fark varsa yeni görev eklemeden önce kayıt tutarlılığını düzelt. |
| 1 | Diyalog açıkken hareket veya ikinci giriş işlenirse yanlış seçenek uygulanabilir. | Seçim anında tuşu basılı tut ve pencere odağını değiştir. Tek karar işlendiğini ve kontrolün geri geldiğini doğrula. |
| 2 | Farklı görünümlerde işaret ve etkileşim alanı ayrışabilir. | Erişilebilen her görünümde aynı tabelaya yaklaş. Görsel işaret, etkileşim komutu ve açılan konuşmanın aynı kişiye ait olduğunu kontrol et. |
| 2 | Trafik, hava ve kalabalık birlikte çalıştığında takılmalar ipucunu kaçırmaya yol açabilir. | Aynı cihazda aynı rotayı sakin ve yoğun koşullarda karşılaştır. Kare sürelerinin 95. yüzdelik değerini ve kaçırılan etkileşimleri kaydet. Önce en fazla fark yaratan bileşeni ayır. |

--- PLAN DOSYASI: docs/02-ARCHITECTURE.md (özet — detay için read_file kullan) ---
# 02 · Oyunun güncel teknik mimarisi ve API kontratı

**Kapsam** · T-03 · 13 Aralık 2026 · Yalnızca belgeleme

## Oyun şu anda hangi parçalardan oluşuyor?

Kod haritası, mahalleler ve görevler etrafında kurulan bir sokak oyununa işaret ediyor. Oyuncunun karşısına çıkan içerik için seçim, diyalog ve defter modülleri var. Dünya tarafında sokak, trafik, kalabalık ve hava durumu ayrı bileşenlerle temsil ediliyor. Oyun durumunun yönetimi ile kayıt işlemleri de ayrı dosyalarda yer alıyor.

Görüntü tarafında hem piksel sokak bileşenleri hem de bir 2.5D sahne bulunuyor. Giriş dosyasındaki `enable3D()` bir 3B etkinleştirme noktası olduğunu gösteriyor. Hangi görünümün açılışta seçildiği, görünümler arasında oyun sırasında geçiş yapılıp yapılamadığı ve hangi efektlerin etkin olduğu haritadan anlaşılamıyor.

**Kanıt sınırı.** Bu özet, kilitli görev tanımındaki AST sembol haritasına ve yerel varlık listesine dayanır. Dosya ve sembol adları mevcut yapıyı gösterir. Aşağıdaki bağlantılar mimari yorumdur. Önerilen doğrulama kuralları ve bütçeler ölçüm sonucu ya da uygulanmış özellik olarak okunmamalıdır.

## Sistem sınırları

Oklar beklenen veri akışını gösterir. Kesikli oklar, kullanımını ayrıca doğrulamak gereken bağlantılardır. Şema birebir TypeScript içe aktarma grafiği değildir.

```mermaid
flowchart LR
    Input["Oyuncu girdisi"] --> Main["main.ts · frame / resetInput"]
    Main --> Core["GameEngine · Action / State"]
    Data["GameContent / WorldData"] --> Core
    Core --> UI["UIManager · Dialogue · Notebook"]
    UI -->|"Seçim"| Core
    Core <-->|"Kayıt ve geri yükleme"| Save["SaveManager"]
    Core --> View["Sokak görünümü"]
    View -.-> Pixel["PixelStreet / PixelScreen"]
    View -.-> Scene["Scene25D / District"]
    Main -.->|"enable3D"| Scene
    Scene -.-> World["Traffic / Crowd / WeatherSystem"]
    Assets["Yerel GLB ve HDR"] -.-> Studio["AssetLoader / SceneRig"]
    Studio -.-> Scene
    Core -.-> Audio["ProceduralAudio / SoundFX"]
    Core -.-> Debug["DebugBridge · telemetri"]
```

Bir görev seçimini izlerken ilk bakılacak yerler `Choice`, `Action` ve `State` tipleridir. Seçimin oyun dünyasındaki sonucu ile defterdeki karşılığının aynı durumdan türemesi önerilir. Örneğin defter bir adımı tamamlandı gösterirken sahne hâlâ önceki adımı gösteriyorsa önce durum geçişi, ardından iki görünümün okuduğu veri karşılaştırılmalı.

## Klasörler ve sorumluluklar

| Konum | Haritada görülen dosyalar | İnceleme konusu |
|---|---|---|
| `src/main.ts` | `frame`, `resetInput`, `enable3D` | Kare döngüsü, girdi ve görünüm başlangıcı |
| `src/core/` | `GameEngine.ts`, `SaveManager.ts` | Oyun durumu, eylemler, kayıt ve geri yükleme |
| `src/data/` | `GameContent.ts`, `WorldData.ts` | Seçimler, mahalleler, eşyalar ve görev tanımları |
| `src/ui/` | `UIManager.ts`, `Dialogue.ts`, `Notebook.ts` | Arayüz, portre, konuşma ve defter |
| `src/graphics/` | `StreetView.ts`, `PixelStreet.ts`, `PixelScreen.ts`, `Scene25D.ts`, `District.ts` | Sokak görünümü, piksel ekranı ve sahne bölümleri |
| `src/graphics/` | `Traffic.ts`, `WeatherSystem.ts`, `ProceduralTextures.ts`, `HopePostShader.ts` | Trafik, hava, doku üretimi ve görüntü işleme |
| `src/entities/` | `ActorRig.ts` | Eklem yapısı, aktör ve kalabalık |
| `src/audio/` | `ProceduralAudio.ts` | Tonlar ve ses üretimi |
| `src/engine/` | `AssetLoader.ts`, `SceneRig.ts`, `ProceduralTextures.ts`, `SoundFX.ts`, `DebugBridge.ts` | Model yükleme, sahne kurulumu, dokular, ses efektleri ve tanılama |
| `public/assets/` | `models/*.glb`, `env/studio_small_08_1k.hdr` | Proje envanterinde listelenen yerel varlıklar |

**İki benzer dosyaya dikkat.** `graphics/ProceduralTextures.ts` içinde `Quality`, `paint`, `sign` ve `halo` gibi semboller var. `engine/ProceduralTextures.ts` ise karo ve ahşap dokuları için `createCheckeredTileTexture` ve `createWoodPlankTexture` işlevlerini içeriyor. Bir doku sorununu incelerken dosya adı tek başına yeterli olmaz.

Varlık listesinde mutfak ekipmanları, yiyecekler, şefler ve müşteriler de bulunuyor. Bu liste tek başına oynanabilir bir restoran döngüsünü kanıtlamıyor. Benzer şekilde araç ve kedi davranışlarına ilişkin gerçekçilik planı, tamamlanmış özelliklerin envanteri olarak kullanılmamalı.

## Veri modelleri ve şema sınırları

Harita tip adlarını veriyor. Alan adları, zorunluluklar, birleşim tiplerinin üyeleri ve kayıt biçimi görünmüyor. Bu yüzden aşağıdaki tablo kavramsal şemayı ve entegrasyonda sınanacak kuralları verir. Gerçek veri üreten bir istemci için TypeScript tanımları esas alınmalı.

| Model ve tanım yeri | Temsil ettiği kavram | Önerilen bütünlük kontrolü |
|---|---|---|
| `State`, `Action` · `core/GameEngine.ts` | Oyun anı ve onu değiştiren istek | Geçersiz eylem önceki durumu korumalı. |
| `Choice` · `data/GameContent.ts` | İçerikte sunulan seçim | Yalnızca o anda sunulan seçim bir kez uygulanmalı. |
| `NeighborhoodType`, `Neighborhood` · `data/WorldData.ts` | Mahalle sınıfı ve mahalle tanımı | Mahalle referansları tanımlı bir hedefe çözülmeli. |
| `ItemDefinition` · `data/WorldData.ts` | Eşyanın içerik tanımı | Eşya kullanan bir adımın referansı içerikte bulunmalı. |
| `Quest`, `QuestStep` · `data/WorldData.ts` | Görev ve görev adımı | Kayıttan dönen ilerleme ilgili görevin geçerli bir adımına veya bitiş durumuna karşılık gelmeli. |
| `SceneHost`, `Chunk` · `graphics/Scene25D.ts` | Sahne bağlantısı ve dünya bölümü | Bir bölüm kaldırıldığında ona ait geçici sahne kaynakları serbest bırakılmalı. |
| `VehicleType`, `Vehicle` · `graphics/Traffic.ts` | Araç sınıfı ve araç örneği | Sonlu olmayan konum ve hız değerleri çizime ulaşmamalı. |
| `GameDebugTelemetry` · `engine/DebugBridge.ts` | Tanılama verisi | Yalnızca açıkça izin verilen ölçümler yayımlanmalı. |

### Kayıt yaşam döngüsü

Önerilen kabul kuralı, geçersiz bir kaydın oynanabilir durumu bozmamasıdır.

1. **Okuma.** `read()` çevresinde kayıt yokluğu, okunamayan veri ve erişim hatası ayrı ayrı sınanmalı. Depolama teknolojisi haritada belirtilmemiş.
2. **Doğrulama.** `restore()` ve `validRun()` incelenirken yapısal denetim ile içerik referanslarının denetimi ayrı ele alınmalı. İşlevlerin çağrı sırası ve mevcut doğrulama kapsamı bilinmiyor.
3. **Kurtarma.** Geçersiz veri etkin duruma geçirilmemeli. `fresh()` üzerinden yeni başlangıç sunulacaksa kullanıcı karar verene kadar eski kayıt korunmalı.
4. **Yazma.** `write()` başarısız olduğunda arayüz kaydın başarılı olduğunu göstermemeli. Başarılı yazma sonrası yeniden açılışta konum, zaman ve görev ilerlemesi kayıttan önceki değerlerle karşılaştırılmalı.

## API kontratı ve erişim noktaları

**HTTP API.** Verilen haritada doğrulanmış bir sunucu rotası, HTTP yöntemi, kimlik doğrulama akışı veya JSON istek/yanıt şeması yok. Harici bir istemcinin çağırabileceği belgelenmiş uç nokta sayısı **0**. Bu bulgu, harita dışındaki servisler hakkında hüküm vermez. Yerel varlık yolları statik dosya konumlarıdır.

**Uygulama içi yüzey.** Aşağıdaki adlar kodda ilgili davranışı bulmaya yarar. Parantezler işlev adını belirtir, parametre sayısını göstermez. Sembollerin dışa aktarım durumu ve dönüş tipleri haritadan çıkarılamaz.

| İhtiyaç | İlgili semboller | Entegrasyon kontrolü |
|---|---|---|
| Oyun döngüsünü izleme | `main.ts` → `frame()`, `resetInput()`, `enable3D()` | Odak kaybı sonrası basılı kalan girdi ve ikinci kare döngüsü oluşmasını sınayın. |
| Durumu yorumlama | `GameEngine`, `place()`, `clock()`, `fresh()`, `validRun()` | Yeni başlangıç ve geri yükleme sonrasında konum ile saat gösterimini karşılaştırın. |
| Kaydı yönetme | `SaveManager.ts` → `read()`, `restore()`, `write()` | Bozuk veri ve yazma hatasında son geçerli kaydı koruyun. |
| Konuşmayı gösterme | `portrait()`, `dialogue()`, `Notebook`, `UIManager` | Hızlı çift seçimle aynı görev adımının iki kez ilerlemediğini sınayın. |
| Sahne ve model hazırlama | `createStudioSceneRig()`, `loadStudioModel()`, `prepareShadowsAndNormalize()` | Ölçek, gölge ve yükleme hatalarını ayrı değerlendirin. |
| Eksik modeli izleme | `buildStylizedFallbackProp()`, `getLoadedGlbModelCount()` | Yedek nesne ile gerçekten yüklenen GLB sayısını birbirinden ayırın. |
| Tanılama | `publishGameDebugState()`, `GameDebugTelemetry` | Yayın hedefini ve izin verilen alanları doğrulayın. |

## Performans bütçeleri

Aşağıdaki sayılar önerilen ilk kabul eşikleridir. Mevcut sürüm için profil sonucu bulunmuyor. Her ölçümde cihaz, tarayıcı, ekran çözünürlüğü, piksel oranı ve etk

--- PLAN DOSYASI: docs/03-DESIGN-SPEC.md (özet — detay için read_file kullan) ---
# Oyunun bugünkü görünümü ve UX spesifikasyonu

## 1. Başka birine aktarılabilecek kısa özet

> Projede mahalleleri, görev adımlarını ve eşyaları tanımlayan bir oyun dünyası var. Sokak görünümü için piksel çizim ve 2.5D sahne bileşenleri bulunuyor. Karakterler, kalabalık, trafik, hava durumu ve işlemsel sesler için ayrı modüller mevcut. Oyuncuya bilgi vermek için portreli diyalog, seçimler ve defter bileşenleri tanımlanmış. Oyun motorunun yanında kayıt okuma, yazma ve geri yükleme işlevleri de var. Tasarımın odak noktası, oyuncunun sokağı izlerken kiminle konuşacağını, hangi kararı verdiğini ve sırada ne olduğunu kolayca takip edebilmesi.

**Kanıt sınırı.** Bu özet kilitli sözleşme ve AST repo haritasına dayanır. Harita bir bileşenin varlığını gösterir. Hangi görünümün varsayılan olduğu, bileşenlerin aynı anda çalışıp çalışmadığı, gerçek ekran metinleri ve kontroller bu bilgilerle kesinleşmez. Çalışan oyun üzerinde görsel inceleme yapılmadı. İlk bölümdeki son cümle tasarım hedefidir. **2–7. bölümler önerilen tasarım ve kabul ölçütleridir.**

| Alan | Haritada görülen dayanak | Açık kalan nokta |
|---|---|---|
| Sokak ve derinlik | `PixelStreet`, `PixelScreen`, `StreetView`, `Scene25D`, `District`, `enable3D()` | Görünüm geçişinin koşulu ve oyuncuya açık olup olmadığı |
| Dünya ve hareket | `ActorRig`, `Crowd`, `Traffic`, `WeatherSystem`, `HopePostShader` | Aktif efektler, hareket yoğunluğu ve kamera davranışı |
| Anlatı ve takip | `Choice`, `portrait()`, `dialogue()`, `Notebook`, `UIManager`, `QuestStep` | Seçimlerin sonuçları, defter içeriği ve açılma biçimi |
| Süreklilik | `GameEngine`, `clock()`, `validRun()`, `SaveManager` | Kayıt sıklığı, zamanın hangi ekranlarda ilerlediği |
| Ses | `ProceduralAudio`, `ProceduralSoundEngine` | Duyulan sesler, ses düzeyi seçenekleri ve mekânsal ses desteği |

Sözleşmede mutfak modelleri ve stüdyo ışık ortamı da listeleniyor. Bu envanter tek başına pişirme, sipariş alma veya restoran işletme akışını doğrulamaz. Takımın araç ve kedi gerçekçiliği planı da mevcut özellikler listesine dahil edilmedi.

## 2. Görsel dil ve bilgi önceliği

**Sokak ana yüzeydir.** Piksel silüetleri, tabela ışıkları ve farklı hızlarda kayan derinlik katmanları mahalleyi ayırt ettirir. Uzak cephelerde düşük kontrast, yürünebilir düzlemde belirgin kenarlar, etkileşim hedefinde açık renkli bir işaret kullanılır. Zemindeki koyu temas gölgesi karakterin hangi düzlemde durduğunu gösterir.

1. **Keşif sırasında** üst solda konum, üst sağda defter erişimi yer alır. Ortadaki alan karakterler ve yol için boş kalır. Yalnızca geçerli hedefin eylemi alt kenarda gösterilir.
2. **Konuşma sırasında** öncelik konuşmacının adı, replik ve seçimlerdedir. Arka plan hafifçe kararır. Portre, konuşmacının adının yerini tutmaz.
3. **Defterde** önce güncel adım ve varsa konum, sonra tamamlanan adımlar gelir. Oyuncu geri döndüğünde önceki kaydırma konumu korunur.

Örnek metin dizisi **“Konuş” → “Adresi sor” → “Deftere eklendi”**. Son bildirim yalnızca ilgili adım gerçekten eklendiyse gösterilir. Bunlar metin örnekleridir, oyundan alınmış replikler değildir.

## 3. Renk, tipografi ve ölçüler

### Arayüz paleti

| Tasarım değişkeni | Değer | Uygulama |
|---|---|---|
| `--ui-bg` | `#101820` | Diyalog zemini, koyu metin gereken açık düğmelerde yazı |
| `--ui-panel` | `#1C2935` | Defter, seçim satırı ve bildirim zemini |
| `--ui-text` | `#FFF4DA` | Ana metin ve konuşmacı adı |
| `--ui-muted` | `#BCCAD3` | Konum, zaman ve ikincil açıklama |
| `--ui-action` | `#FFD166` | Birincil eylem dolgusu ve hedef işareti |
| `--ui-focus` | `#73E6DD` | Klavye odağı, koyu zeminde dış çizgi |
| `--ui-success` | `#95E6A5` | Onay simgesi ve tamamlanma metni |
| `--ui-error` | `#FF9B91` | Hata simgesi ve kurtarma açıklaması |

Metin panelleri opak tutulur. Açık sarı düğmede koyu yazı kullanılır. Odak halkasıyla düğme arasına 2 px koyu boşluk bırakılır. Dünya işaretinin ince koyu çevresi, açık cephe önünde de şekli korur. Renk değişkenleri önerilen adlardır.

### Yazı ve yerleşim

| Rol | 390 px genişlikte | 1280–1920 px genişlikte | Ağırlık |
|---|---|---|---|
| Defter başlığı | 24/30 px | 32/40 px | 700 |
| Konuşmacı ve bölüm adı | 18/24 px | 20/28 px | 700 |
| Replik ve seçim | 16/24 px | 18/28 px | 400 ve 600 |
| İkincil bilgi | 14/20 px | 16/24 px | 500 |

Değerler yazı boyutu/satır yüksekliğidir. Uygulamada kök yazı boyutuna göre ölçeklenir. Gövde için `system-ui, "Segoe UI", sans-serif` kullanılır. Piksel yazı yalnızca kısa tabelalarda ve Türkçe karakterlerin tamamı mevcutsa kullanılır. Arayüz metni sahnenin düşük çözünürlüklü çiziminden bağımsız kalır. Büyük harf dönüşümünde Türkçe dil kuralları uygulanır.

Boşluk ölçeği 4, 8, 12, 16, 24 ve 32 px. Panel köşesi 8 px, ince kenar 2 px. Metin sütunu en fazla 65 karakter genişliğindedir. Uzun seçimler satır kırar, eylemin anlamı üç noktayla kesilmez.

| Görünüm | Dış pay | Diyalog | Defter |
|---|---|---|---|
| 390–767 px | 16 px + güvenli alan | Alttan açılır, portre 48 px, seçenekler tek sütun | Tam ekran, listeden ayrıntıya geçiş |
| 768–1199 px | 24 px | Altta ortalı, en fazla 720 px | Liste ve ayrıntı yeterli alan varsa yan yana |
| 1200–1920 px | 32 px | En fazla 840 px, portre 80 px | Ortalı, en fazla 960 px, liste 288 px |

Kısa yatay ekranlarda önce portre kaldırılır. Başlık ve kapatma eylemi erişilebilir kalır, içerik tek bir dikey alanda kayar. Yakınlaştırmada kullanılabilir genişlik 390 px altına indiğinde tek sütun korunur.

## 4. Ekran akışları

```mermaid
flowchart TD
    A[Başlangıç] --> B{Kayıt durumu}
    B -->|Geçerli| C[Devam et]
    B -->|Kayıt yok| D[Yeni oyun]
    B -->|Okunamadı| E[Kayıt uyarısı]
    E -->|Yeniden dene| B
    E -->|Yeni oyun onayı| D
    C --> F[Sokak]
    D --> F
    F -->|Konuş| G[Portre ve replik]
    G -->|Seçenek varsa| H[Seçim]
    H -->|Bir kez uygula| I[Sonuç]
    I -->|Konuşma sürüyor| G
    I -->|Bitti| F
    G -->|Son replik ve seçim yok| F
    F -->|Defteri aç| J[Adım listesi]
    J -->|Adım seç| K[Ayrıntı]
    K -->|Geri| J
    J -->|Kapat| F
```

| Durum | Oyuncunun gördüğü | Girdi ve geri dönüş |
|---|---|---|
| Kayıt okunamadı | “Kayıt açılamadı. Yeniden dene.” | Eski veri korunur. Üzerine yazma gerekiyorsa sonucu açıkça anlatan ayrı onay alınır. |
| Hedef değişti | Yeni hedef adı ve tek eylem | Önceki hedefin komutu geçersizleşir. Eşit mesafede mevcut hedef korunur. |
| Replik yazılıyor | Konuşmacı ve açılan metin | İlk etkinleştirme metni tamamlar. Sonraki fiziksel basış ilerletir. |
| Seçim bekleniyor | Ayrı, tam metinli düğmeler | Odak seçimi uygulamaz. Sonuç gelene kadar yinelenen etkinleştirmeler yok sayılır. |
| Defter boş | “Henüz bir görev kaydı yok.” | Kapatma eylemi görünür kalır. |
| Kayıt yazılamadı | “İlerleme kaydedilemedi.” ve yeniden deneme | Başarı göstergesi verilmez. Oturumdaki ilerleme korunur. |

Konuşma ve defter açıldığında sokak girdisi askıya alınır. Önerilen varsayılan davranış, karar süresince oyun saatini de durdurmaktır. Kapanışta basılı kalan tuşlar bırakılana kadar hareket başlatılmaz. Zorunlu karar ekranında geri eylemi kendiliğinden bir yanıt seçmez.

## 5. Bileşen hiyerarşisi

Aşağıdaki ağaç görsel sorumlulukları gösterir. Kod sınıfları veya DOM kimlikleri için yeni bir sözleşme tanımlamaz.

```mermaid
flowchart TB
    Root[Oyun yüzeyi] --> World[Sokak sahnesi]
    World --> Back[Uzak cephe ve ışık]
    World --> Play[Karakterler ve trafik]
    World --> FX[Hava ve sahne efektleri]
    Root --> HUD[Sürekli bilgi]
    HUD --> Place[Konum ve defter düğmesi]
    HUD --> Target[Hedef ve eylem]
    Root --> Layer[Etkin panel]
    Layer --> Talk[Diyalog]
    Talk --> Line[Portre, ad ve replik]
    Talk --> Options[Seçenekler]
    Layer --> Book[Defter]
    Book --> Steps[Adım listesi ve ayrıntı]
    Layer --> Warning[Kayıt uyarısı]
    Root --> Status[Durum bildirimi]
```

Tek seferde bir panel girdi alır. Kayıt uyarısı bir kararın üstüne gelirse karar ve odak saklanır. Bildirim, seçimlerin üstünü örtmez ve odağı almaz. Aynı olayın yinelenen bildirimleri birleştirilir. Geçici bildirimin taşıdığı önemli bilgi defterde veya ilgili panelde tekrar okunabilir.

## 6. Animasyon, ışık ve ses

| Olay | Önerilen davranış | Azaltılmış hareket |
|---|---|---|
| Hedefe yaklaşma | İşaret 120 ms içinde belirir, ardından sabit kalır | Anında göster |
| Panel açma | 160 ms boyunca 8 px yukarı kayma, yavaşlayarak durma | Konum 

--- PLAN DOSYASI: docs/04-ROADMAP.md (özet — detay için read_file kullan) ---
# 04 · Uygulama yol haritası ve test planı

## Oyunun bugünkü hali

Repo haritası, mahalleler ve sokaklar etrafında kurulan, diyalog ve seçim içeren bir oyuna işaret ediyor. Oyuncunun deneyimini anlamak için ilk olarak şu kısa akışı incelemek gerekiyor. Bir konuma gir, bir etkileşim bul, seçim yap, sonucunu kontrol et ve oyunu yeniden aç. Bu akış, oyuncunun dünyada ne yapabildiğini ve hangi kararlarının kalıcı olduğunu gösterecek.

**Kanıt sınırı** — Bu belge kilitli sözleşmeye, AST repo haritasına ve ekip devir notlarına dayanır. Oyun çalıştırılmadı. Semboller, ilgili kodun bulunduğunu gösterir. Hangi özelliklerin oyuncuya açık olduğu, birbirine nasıl bağlandığı ve hangi platformlarda çalıştığı henüz doğrulanmadı.

| Alan | Haritada görülen yapı | İlk oynanışta yanıtlanacak soru |
|---|---|---|
| Dünya ve ilerleme | `WorldData` içinde mahalle, görev, görev adımı ve eşya tanımları, `GameEngine` içinde `place()` ve `clock()` | Başlangıç konumu neresi? Konum, zaman veya görev hangi eylemle değişiyor? |
| Kararlar ve arayüz | `GameContent.Choice`, `Dialogue`, `Notebook`, `UIManager` | Oyuncu kararının sonucunu nerede görüyor? Defter neyi hatırlatıyor? |
| Oturum | `fresh()`, `validRun()`, `SaveManager` içinde `read()`, `write()`, `restore()` | Kayıt ne zaman oluşuyor? Geri dönünce hangi bilgiler korunuyor? |
| Görüntü ve hareket | `PixelStreet`, `PixelScreen`, `Scene25D`, `enable3D()`, `resetInput()`, `frame()` | İlk açılan görünüm hangisi? Görünüm değişimi oyuncuya açık mı? |
| Sokak atmosferi | `Traffic`, `Crowd`, `WeatherSystem`, `ProceduralAudio` | Aynı sokakta hangi görsel ve işitsel olaylar gerçekten tetikleniyor? |

Ekipteki gerçekçilik planında geçen eklemli kedi hareketleri, ayrıntılı araç sesleri ve fizik iyileştirmeleri gelecek çalışma adaylarıdır. Stüdyo envanterindeki mutfak modelleri de tek başına yemek yapma mekaniğini kanıtlamaz. İlk incelemede yalnızca erişilebilen içerik güncel özellik listesine alınır.

## Fazlar ve kabul kriterleri

Bu teslim yalnızca belgedir. Aşağıdaki fazlar, bir sonraki uygulama ve doğrulama çalışması için önerilen sırayı gösterir. Süre tahmini için önce F0 bulguları gerekir.

```mermaid
flowchart TD
    A["F0 · Mevcut sürümü gözle"] --> B["F1 · Oynanış ve kayıt"]
    B --> C["F2 · Görüntü, ses ve giriş"]
    C --> D["F3 · Sürüm adayını doğrula"]
    D --> E{"Yayın ölçütleri sağlandı mı?"}
    E -->|Hayır| F["Kusuru düzelt ve ilgili testi yinele"]
    F --> D
    E -->|Evet| G["Kademeli yayın ve izleme"]
    G --> H{"Kritik gerileme var mı?"}
    H -->|Evet| I["Yayını durdur ve geri dön"]
    H -->|Hayır| J["Dağıtımı tamamla"]
```

| Faz | Sorumlu ve yapılacak iş | Çıkış ölçütü |
|---|---|---|
| F0 · Mevcut durum | QA ve tasarım, temiz profilde ilk ekranı, kontrolleri, erişilebilir ilk etkileşimi ve kayıt anını belgeler. | Aynı sürümde ikinci kişi kayıtlı adımlarla aynı etkileşime ulaşır. Görülemeyen özellikler ve engeller ayrı listelenir. |
| F1 · Oyun mantığı | Oyun mantığı ekibi bir seçimin önceki ve sonraki durumunu karşılaştırır. Geçerli ve bozuk kayıtlarla geri yüklemeyi sınar. | T01–T05 geçer. Yeniden açılışta doğrulanmış kalıcı alanlar eşleşir. Tek seçim iki kez uygulanmaz. |
| F2 · Sunum | Grafik, ses ve arayüz ekibi F0 rotasını desteklenen görünümlerde ve ekran boyutlarında tekrarlar. | T06–T10 kapsamındaki geçerli senaryolar geçer. Giriş takılması, erişilemeyen zorunlu kontrol veya ilerlemeyi engelleyen görüntü kaybı kalmaz. |
| F3 · Yayın | Sürüm sorumlusu dağıtılacak paketi önizleme ortamında kurar, önceki sürümden yükseltmeyi ve geri dönüşü dener. | T11–T12 geçer. Yayın kontrol listesi tamamlanır ve geri dönüş için uyumlu sürüm belirlenir. |

**Kapsam kararı** — F0'da bir özellik görünmüyorsa önce sürüm hedefi kontrol edilir. Hedeflenen ancak açılamayan özellik engel olarak kaydedilir. Kapsam dışı özellik için gerekçe yazılır. Çalıştırılmamış bir test başarılı sayılmaz.

## Tekrarlanabilir test düzeni

1. Sürüm kimliğini, cihazı, işletim sistemini, tarayıcı sürümünü, ekran ölçüsünü ve etkin görünümü kaydet. Gerçek oyuncu kayıtlarını korumak için ayrı test profili kullan.
2. Temiz oturumda ilk erişilebilir seçim ekranına git. Kontrol adlarını, ekran metnini ve izlenen yolu aynen kaydet. Bu yolu sonraki testlerde sabit tut.
3. Seçimden önce **A**, seçimden ve doğrulanmış kayıt anından sonra **B**, yeniden açılışta **C** gözlemini al. Görülebilen konum, görev adımı, eşya, diyalog ve defter bilgilerini karşılaştır. Kendiliğinden ilerleyen saat ve rastgele çevre olaylarını ayrı değerlendir.
4. A ile B arasındaki beklenen değişimi oyun metni veya onaylanmış davranış tanımından belirle. B ile C arasında yalnızca kalıcı olması beklenen alanları karşılaştır. Beklenti belirsizse sonucu incelemeye bırak.

### Mantık ve kayıt

| Kimlik | Uygulama | Beklenen sonuç |
|---|---|---|
| T01 | Kayıtsız profilde başlat, F0 rotasını iki temiz oturumda tekrarla. | Başlangıç ekranı kullanılabilir. Önceki denemeden ilerleme taşınmaz. |
| T02 | A durumundan tek seçim yap. Aynı noktada hızlı çift tıklama veya art arda onay ile yeniden dene. | Bir kararın etkisi bir kez uygulanır. İkinci giriş sonraki ekranı istemeden geçmez. |
| T03 | Ayrı profillerde aynı kararın iki farklı seçeneğini dene. Varsa görev ve defter ekranlarını açıp kapat. | Her dal kendi tanımlı sonucunu verir. Görünen bilgiler çelişmez. Ortak sonuca bağlanan dallarda yapay fark aranmaz. |
| T04 | B kaydından sonra sekmeyi kapat, aynı profilde tekrar aç ve devam et. | C'deki kalıcı bilgiler B ile eşleşir. Son karar yeniden işlenmez ve sonraki etkileşim çalışır. |
| T05 | Geçerli test kaydının kopyasını al. Ayrı denemelerde eksik alanlı ve okunamayan kopyalarla açılışı sına. | Geçersiz durum oyuna uygulanmaz. Açılış kilitlenmez. Oyuncu güvenli bir başlangıca veya kurtarma yoluna erişir. Sağlam kopya geri yüklenebilir. |

### Sunum, performans ve dağıtım

| Kimlik | Uygulama | Beklenen sonuç |
|---|---|---|
| T06 | Hareket sırasında sekme değiştir, tuşu dışarıda bırak ve geri dön. Varsa dokunmatik girişi de kesintiye uğrat. | Yeni giriş olmadan hareket sürmez. Tek komut tek tepki üretir. |
| T07 | Desteklenen her görünümde aynı konuma ulaş. Geçiş sunuluyorsa A durumunda görünümü değiştir. | Konum ve ilerleme korunur. Diyalog ve kontroller kullanılabilir kalır. |
| T08 | 390 × 844, 1366 × 768 ve 1920 × 1080 ölçülerinde en uzun erişilebilir diyaloğu ve defteri aç. | Metin okunabilir, son seçenek ve kapatma kontrolü erişilebilir. Üst üste binen alanlar girişi engellemez. |
| T09 | Sesli bir sahnede ilk kullanıcı etkileşimini, sekmeye geri dönüşü ve varsa sessize alma işlemini üç kez dene. | Aynı ortam sesi katlanmaz. Sessiz tercih etkin olduğu sürece ses başlamaz. |
| T10 | Aynı cihazda 15 saniye ısınmadan sonra yoğun sokak rotasını 60 saniyelik üç tur çalıştır. Kare sürelerini ve bellek eğilimini kaydet. | Önerilen hedef, üç turun 95. yüzdelik kare sürelerinin ortancasının 33,3 ms veya altında olmasıdır. Sürekli bellek artışı varsa aynı rotada tekrar ölçüp nedenini incele. |
| T11 | Önizlemede önbelleksiz açılış yap. Gerçekten istenen bir görsel varlığı test ortamında engelle, sonra erişimi geri aç. | Normal açılışta zorunlu dosyalar yüklenir. Kesintide anlaşılır hata veya yedek görüntü sunulur. Erişim dönünce kayıt kaybı olmadan devam edilir. |
| T12 | Önceki sürümün test kaydıyla adayı aç, ilerle ve kaydet. Geri dönüşü önce izole bir kopyada prova et. | Eski kayıt adayda okunur. Geri dönülen sürüm yeni kaydı güvenle okur veya uyumsuz kaydı koruyan kurtarma yöntemi doğrulanır. |

T10 eşiği ölçülmüş performans verisi değildir. Hedef cihaz ve eşik F0'da kesinleştirilir. Önceki yayın yoksa T12 için ilk sürüm gerekçesi kaydedilir ve aynı paketin yeniden kurulmasıyla kayıt korunumu sınanır.

## Canlıya alma kontrol listesi

### Yayından önce

- [ ] Sürüm kimliği, hedef cihazlar, desteklenen görünümler ve test edilen paket eşleşiyor.
- [ ] Her testin sonucu, ortamı, beklenen ve gözlenen davranışı, kanıtı ve sorumlusu kayıtlı. Engelli ve kapsam dışı testlerin gerekçesi var.
- [ ] Açılışı veya ilerlemeyi durduran, kayıt kaybettiren ya da zorunlu kontrolleri erişilemez kılan açık hata yok.
- [ ] Dağıtım adresinde temiz yükleme ve yenileme çalışıyor. Zorunlu kaynaklarda eksik dosya, boş yanıt veya yanlış içerik türü yok.
- [ ] Hata ekranları ve test kanıtları gizli anahtar, ham oyuncu kaydı veya çağrı yığını içermiyor.
- [ ] Geri dönüş paketi, kayıt uyumluluğu, karar sorumlusu 

--- PLAN DOSYASI: docs/GERCEKCILIK_PLANI.md (özet — detay için read_file kullan) ---
# Son Kuruş — Yaşayan sokak

**Durum — Onay bekliyor · 13 Aralık 2026**

Hedef, piksel görünümünü korurken aynı olayın görüntüde, seste ve oyuncunun kararlarında tutarlı sonuçlar üretmesi. İlk deneme alanı İskele’de tek bir durak olacak. Burada hareket ve ses ikna edici olduğunda sistemi altı semte yayacağız.

## İlk sahne nasıl hissettirmeli?

Akşamüstü fırının önündesin. Yağmur başlıyor. Bir kedi tentenin altına geçip ön patisini yalıyor. Sağdan gelen dolmuşu görmeden önce lastiklerini duyuyorsun. Durakta yavaşlarken motor sesi düşüyor, su birikintisinden geçerken kısa bir sıçrama duyuluyor. Araç durunca tekerlekler ve lastik sesi kesiliyor, rölanti sürüyor. Kedi başını sese çeviriyor. Sen de son otobüse yetişmekle içeride ısınıp yağmurun dinmesini beklemek arasında karar veriyorsun.

## Bugün yapay hissettiren üç neden

| Mevcut davranış | Planlanan değişiklik |
|---|---|
| `ProceduralAudio.passBy` her araca aynı 1,65 saniyelik tonu çalıyor. | Araç hareket ettikçe ses konumu, devir, yük ve lastik sesi güncellenecek. |
| `PixelStreet.cat` kediyi ekran genişliğine göre sürekli sola kaydırıyor. | Kedi dünya koordinatında yaşayacak, çevresini algılayacak ve kendi rotasını seçecek. |
| `PixelStreet` ve `Scene25D` trafiği ayrı ayrı yürütüyor. | Tek dünya durumu hareketi, animasyonu, sesi, hava koşullarını ve kayıtları besleyecek. |

## 1. Three.js dünyası, piksel görüntüsü

- Sokağı, araçları, insanları ve hayvanları aynı Three.js sahnesinde modelle. Yandan bakışı ortografik kamerayla koru. Ön plan, kaldırımlar ve uzak yapılar farklı derinliklerde olsun.
- Sahneyi düşük çözünürlüklü bir hedefe çiz. En yakın piksel örneklemesi, sınırlı renk paleti ve gölgelerde seyrek piksel desenleri kullan. Görüntüyü piksel ızgarasına hizala. Fizik konumları kesintisiz kalsın.
- Türkçe metinleri, diyalogları ve dokunmatik düğmeleri ekran çözünürlüğünde tut. Sesleri Three.js konumsal ses kaynakları ve Web Audio üzerinden yönet.
- Dünya için metre, saniye ve kilogram kullan. Tek bir 60 