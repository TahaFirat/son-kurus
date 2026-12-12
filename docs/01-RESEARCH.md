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
| 3 | Araç sesleri konuşma veya etkileşim ipuçlarını örtebilir. | Aynı karşılaşmayı ses açık ve kapalı dene. Kritik bilgi yalnızca sesle taşınıyorsa görsel karşılığını ekle. |

## Yeni proje metni geldiğinde

Önce üç soruyu yanıtla. Oyuncu kimi yönetiyor? İlk oturumda hangi somut hedefi tamamlıyor? Geri döndüğünde ne değişmiş olmalı? Bu yanıtlar, kedi davranışlarının ana mekanik mi yoksa çevre ayrıntısı mı olduğunu ve saat sisteminin oynanışa nasıl katılacağını belirler.

Yeni metindeki her iddiayı yukarıdaki durum tablosuyla eşleştir. Bir sembol bulunuyorsa bileşeni mevcut olarak işaretle. Davranışı ancak oynanışta gözlemlendiğinde doğrulanmış say. Ekip planında kalan veya ilk kez önerilen özellikleri ayrı tut. Böylece sonraki belge bugünkü oyunu ve hedeflenen sürümü birbirine karıştırmadan anlatabilir.
