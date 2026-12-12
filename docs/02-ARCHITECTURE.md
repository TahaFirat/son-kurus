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

Aşağıdaki sayılar önerilen ilk kabul eşikleridir. Mevcut sürüm için profil sonucu bulunmuyor. Her ölçümde cihaz, tarayıcı, ekran çözünürlüğü, piksel oranı ve etkin görünüm kaydedilmeli.

| Ölçüm | Hedef | Deney |
|---|---:|---|
| Masaüstü kare aralığı, 1920 × 1080 | p95 ≤ 16,7 ms | Isınma sonrası yoğun trafikte 60 saniye yürüyüş |
| Mobil kare aralığı, 390 × 844 | p95 ≤ 33,3 ms | Aynı rota ve benzer trafik yoğunluğu |
| Seçimden ilk görünür geri bildirime süre | p95 ≤ 100 ms | Diyalog ve defterde toplam en az 50 etkileşim |
| Oynanışta ana iş parçacığını 50 ms üzerinde tutan görev | 60 saniyede 0 | Bölge geçişi ve kayıt sırasında performans izi |
| Sahne kaynaklarının kalıcı artışı | Isınma sonrasına göre ≤ %5 | Aynı bölgeye 10 gidiş dönüş sonrası canlı doku ve geometri sayılarını ayrı karşılaştırma |

p95, örneklerin yüzde 95'inin altında veya eşit kaldığı değerdir. Piksel ve 2.5D yolları ayrı çalıştırılabiliyorsa sonuçları ayrı raporlayın. Kare süresi aşımında önce ana iş parçacığı ile GPU yükünü ayırın. Bölge geçişinde sıçrama varsa doku üretimini ve model hazırlığını, sürekli düşüş varsa görünür araç ve aktör sayısını inceleyin.

## Güvenlik bütçeleri

Bu eşikler önerilen yayın koşullarıdır. Uygulanmış korumalar hakkında denetim sonucu yoktur.

| Sınır | İzin verilen ihlal | Doğrulama |
|---|---:|---|
| Girdi ve kayıt | 0 geçersiz durum geçişi | Bilinmeyen eylem, bozuk kayıt ve geçersiz görev referansı deneyin. |
| Varlık yolu | 0 izinli kök dışı erişim | Model anahtarını sabit envanterden çözün. Üst dizin, kodlanmış ayraç, mutlak yol ve dış URL girişlerini yükleme öncesi reddedin. |
| Diyalog ve defter | 0 çalıştırılabilir kullanıcı içeriği | Dışarıdan gelen metinleri düz metin olarak gösterin. İşaretleme içeren girdinin çalışmadığını sınayın. |
| Hata ve telemetri | 0 gizli anahtar, ham kayıt veya çağrı yığını sızıntısı | Yükleme ve kayıt hatalarında kullanıcı mesajını ve tanılama çıktısını inceleyin. |

## Başka bir ekibe aktarırken

Oyunu mahalleler, görevler, diyaloglar ve sokak simülasyonu üzerinden anlatın. Mevcut teknik dayanak, istemci tarafındaki oyun ve görüntüleme modülleridir. Oynanabilir bölüm sayısı, varsayılan görüntü modu, kayıtların nerede saklandığı ve gerçek cihaz performansı için çalışma zamanı doğrulaması gerekir. Yeni bir entegrasyona başlamadan önce özellikle `State`, `Action`, `Choice` ve kayıt biçiminin gerçek tanımlarını eşleştirin.
