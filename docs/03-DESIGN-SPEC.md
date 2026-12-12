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
| Panel açma | 160 ms boyunca 8 px yukarı kayma, yavaşlayarak durma | Konum sabit, anında aç |
| Seçim onayı | 100 ms içinde kenar ve simge değişir | Aynı son durum doğrudan gösterilir |
| Replik | İsteğe bağlı, saniyede 30 karakter, tek basışla tamamlanır | Tam metin ilk karede görünür |
| Sokak hareketi | Uzak katman daha yavaş kayar, yağış ve parıltı arayüzün arkasında kalır | Paralaks, kamera sarsıntısı ve titreşen ışık kapalı |

Piksel görünümünde kamera ve nesneler aynı çizim ızgarasına hizalanır. İnce kenarlarda titreme görülürse önce ölçekleme ve kamera yuvarlaması denetlenir. Sahne renk işlemesi arayüzü etkilemez. Kare süresi uzadığında önce dekoratif parçacıklar ve ışık yoğunluğu azaltılır. Etkileşim işareti ve metin güncellemeleri önceliğini korur.

Ortam, konuşma ve geri bildirim seslerinin düzeyleri ayrı ayarlanabilir olmalıdır. Konuşmada ortam sesi yumuşakça kısılır. Trafiğin yönü gibi karar etkileyen bir ses için ekranda yön ve olay bilgisi de verilir. Sessiz kullanımda tüm kararlar anlaşılır kalır.

## 7. Erişilebilirlik ve kabul ölçütleri

Bu tablo uygulama sırasında sınanacak hedefleri tanımlar. Mevcut sürüm için uygunluk beyanı değildir.

| Kontrol | Geçme koşulu |
|---|---|
| Kontrast | Normal yazı en az 4,5:1, büyük yazı ve gerekli grafikler en az 3:1. Odak, hata ve seçili durum ayrı ayrı ölçülür. |
| Klavye | Yalnızca klavyeyle konuşma başlatılır, seçim yapılır, defter açılıp kapatılır. Tab ve Shift+Tab sırası görsel sırayı izler. Enter veya Boşluk odaktaki düğmeyi çalıştırır. |
| Odak | En az 2 px görünür halka kaydırma sırasında kesilmez. Açık panelin arkasına odak geçmez. Kapanışta odak çağıran denetime, o yoksa oyun yüzeyine döner. |
| Dokunma | Etkin alan en az 44 × 44 CSS px, komşu eylemler arası en az 8 px. Üzerine gelmeyi gerektiren işlem yoktur. |
| Ekran okuyucu | Sayfa dili Türkçedir. Panellerin adı, düğmelerin eylemi ve hedefin adı okunur. Replik tek seferde tam metin olarak duyurulur. Dekoratif portre tekrar okunmaz. |
| Yakınlaştırma | 390 px ve 1920 px genişlikte, ayrıca %200 yakınlaştırmada en uzun seçim ve defter ayrıntısı yatay kaydırma gerektirmeden okunur. |
| Renk ve hareket | Gri tonlamada tamamlanan, seçili ve hatalı durumlar metin veya simgeyle ayrılır. Sistem hareket azaltma tercihi uygulanır. Hızlı flaş kullanılmaz. |
| Girdi güvenliği | Konuşma açılırken basılı tutulan tuş ilk seçeneği onaylamaz. Hızlı çift dokunma yalnızca bir sonuç üretir. |

**Örnek uçtan uca kontrol.** Dar ekranda, ses kapalı ve hareket azaltma açıkken bir konuşma başlat. Uzun bir yanıtı seç, sonucu oku, defteri aç ve ilgili adımın yalnızca bir kez güncellendiğini kontrol et. Defteri kapatınca aynı sokak konumuna dönüldüğünü ve karakterin yeni bir girdi olmadan hareket etmediğini doğrula. Bu akışı geniş ekranda yalnızca klavyeyle tekrarla.
