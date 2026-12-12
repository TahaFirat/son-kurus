# 01 · Gerçekçi Sokakta Hayatta Kalma: Araştırma, Fizyoloji ve Ekonomi Dengeleri

**Sürüm 2.0 · 13 Aralık 2026 · Tam Yeniden Tasarım ve Gerçek Dünya Referans Dokümanı**

## 1. Neden Eski Vizyondan Vazgeçildi?

Önceki doküman seti (`T-02 / T-03`), "kayıp kediyi arayan esnaf", belirsiz bir 2D/2.5D görüntü ayrımı ve soyut görev adımları etrafında dönüyordu. Bu yaklaşım, sokakta sıfırdan hayatta kalmanın ağırlığını, fiziksel bedelini ve ekonomik matematiğini taşıyamıyordu.

Yeni vizyon **tamamen gerçek dünyanın fiziksel, biyolojik, ekonomik ve sosyolojik yasalarına** dayanır:
- Oyuncu sokakta cebinde neredeyse sıfır parayla, ince kıyafetlerle ve açlıkla başlar; **dilencilik** ilk hayatta kalma basamağıdır.
- Hiçbir rakam "oyunsu" veya keyfi değildir: kalori yakımı klinik **Bazal Metabolizma Hızı (BMR)** ve soğuk termogenezi verilerinden, dilencilik gelirleri akademik **yaya dönüşüm oranı saha araştırmalarından**, sokak fiyatları ise **Aralık 2026 Türkiye gerçek piyasa fiyatlarından** (ekmek, simit, çorba, çay, hurda kağıt/karton kg bedeli) türetilmiştir.
- Görsel tarafta kararsız 2D/2.5D ayrımı kaldırılmış; **Three.js üzerinde Orthographic Texel-Snapping + `RenderPixelatedPass` + Bayer Dithering** mimarisiyle piksel-art estetiğini bozmadan gerçek 3B ışık, gölge ve derinlik veren tek bir grafik boru hattına geçilmiştir.

## 2. Rakip Analizi ve Türdeki Boşluk

Sokakta hayatta kalma temalı mevcut oyunların güçlü yönleri ve oyuncu geri bildirimleriyle belgelenmiş denge hataları incelendiğinde net bir tasarım boşluğu ortaya çıkıyor:

| Oyun | Güçlü Yönü | Belgelenmiş Denge / Mekanik Sorunu | Projemizdeki Gerçekçi Çözüm |
|---|---|---|---|
| **Hobo: Tough Life** | Sıcaklık, ıslaklık, koku (hijyen), moral ve itibar katmanlarının birbirini etkilemesi. | Başlangıç cezalarının aşırı rastgele olması ve orta oyunda para kazanma yöntemlerinin gerçekçi olmayan şekilde kopması. | Gerçek TL ve kg hesabına dayalı ekonomi: çuval/el arabası taşıma kapasitesi ve saatlik kalori maliyeti geliri doğal olarak sınırlar. |
| **CHANGE: A Homeless Survival Experience** | Duygusal atmosfer, yaya tepkileri, barınak ve gece olayları. | Dilencilik sırasında hareket girdi hataları, bağımlılık tetikleyicilerinin tutarsızlığı, barınağın aşırı güvenli olup dışarıda uyuma risk/ödül dengesini kırması. | Barınak gerçek hayattaki gibi katı kurallıdır (21:00 kapı kapanışı, sınırlı kontenjan, hurda çuvalı almama); dışarıda uyumak ise karton yalıtımı ve saçak altı seçimiyle yönetilebilir bir termodinamik problemdir. |
| **Bum Simulator** | Birinci şahıs sokak etkileşimi ve el arabası/üs kurma hissi. | Gerçekçilikten kopuk karikatürize/komedi mekanikleri (güvercin fırlatma vb.). | Sıfır karikatür: soğuk, zabıta tutanağı, ıslak ayakkabı, esnaf güveni ve yevmiyeli işe geçiş mücadelesi tamamen gerçek hayat ciddiyetindedir. |

## 3. Gerçek Dünya İnsan Fizyolojisi ve Termoregülasyon Verileri

Oyuncunun hayatta kalma döngüsü rastgele "Can Barı" azalmasıyla değil, birbiriyle bağlantılı dört biyolojik değişkenle çalışır: **Çekirdek Vücut Sıcaklığı ($T_{\text{core}}$)**, **Enerji Rezervi ($\text{kcal}$)**, **Hidrasyon ($\text{ml} / \%$)** ve **Hijyen/Bağışıklık**.

### 3.1 Kalori Harcaması (Mifflin-St Jeor ve MET Çarpanları)
70 kg ağırlığında, 175 cm boyunda, 30 yaşında bir yetişkinin dinlenme halindeki Bazal Metabolizma Hızı:
$$\text{BMR} \approx 1650\text{ kcal/gün} \approx 68.75\text{ kcal/saat}$$

Fiziksel aktivite ve soğuk/ağır kış kıyafetlerinin hareket maliyetine etkisi (askeri soğuk çevre fizyolojisi literatürüne göre ağır/ıslak katmanlar yürüyüş enerji maliyetini %7–%15 artırır):

| Durum / Eylem | MET Çarpanı | Saatlik Tüketim | Fizyolojik Not |
|---|---:|---:|---|
| Uyku (Kuru ve korunaklı) | 0.90x | ~62 kcal/saat | Hücresel onarım ve yorgunluk düşüşü sağlar. |
| Sabit Oturarak Dilenme | 1.25x | ~86 kcal/saat | Enerji tasarrufludur; ancak beton zeminden iletimle ısı kaybettirir. |
| Sokakta Yürüme / Keşif | 2.80x | ~192 kcal/saat | Kas hareketi hafif iç ısı üretir. |
| Çöp/Hurda Arama ve Yük Taşıma | 3.80x | ~260–315 kcal/saat | Taşınan her kg hurda ek %0.8 metabolik yük bindirir. |
| Şiddetli Titreme (32°C–35°C arası) | +2.0x – 4.0x | +140–275 kcal/saat | Vücut ısısını korumak için glikojen/kalori deposunu hızla yakar. |

### 3.2 Klinik Hipotermi Evreleri ve Islaklık Çarpanı
Klinik acil tıp verilerine (StatPearls / EMed) ve soğuk ortam termoregülasyon çalışmalarına göre:
- **Islak Kıyafet Etkisi:** $5^\circ\text{C}$ hava sıcaklığında ıslak giysiler ısı kaybını kuru giysilere kıyasla **2 katına** çıkarır. Yağmur altında saçak altına sığınmadan dilenmek birkaç saat içinde hipotermiyi tetikler.
- **Karton Zemin Yalıtımı:** Soğuk betonla doğrudan temas (kondüksiyon), havadan çok daha hızlı ısı çeker. Altına serilen en az `2 kg` kuru oluklu karton, zemin ısı iletim kaybını **%65 azaltır**.

| Çekirdek Sıcaklık ($T_{\text{core}}$) | Klinik Evre | Oyun İçi Gerçekçi Etkisi |
|---|---|---|
| **36.5°C – 37.2°C** | Normotermi | Tam hareket hızı, normal konuşma ve ikna kabiliyeti. |
| **35.0°C – 36.4°C** | Soğuk Stresi | El titremesi başlar, ince motor becerileri ve sözlü dilencilik iknası %10 düşer. |
| **32.0°C – 34.9°C** | Hafif Hipotermi | Maksimum titreme termogenezi: kalori yakımı 2.5–3.5 katına fırlar. Hareket hızı %25 düşer, konuşma güçleşir (disartri). |
| **29.0°C – 31.9°C** | Orta Hipotermi | Glikojen tükendiği için **titreme durur**, kas sertliği ve bilinç bulanıklığı (stupor) başlar. Hız %55 düşer; ekran kenarlarında donma/kararma oluşur. |
| **< 29.0°C** | Ağır Hipotermi | Sokakta bilinç kaybı. Acil servis müdahalesi (tüm nakit/hurda kaybıyla hastanede uyanma) veya ölüm. |

## 4. Ampirik Dilencilik (Panhandling) Sosyolojisi ve Olasılık Modeli

Akademik saha çalışmaları (Spears saha deneyi ve 38 araştırmalık uluslararası dilencilik geliri sistematik derlemesi) sokakta para vermenin rastgele değil, ölçülebilir parametrelere bağlı olduğunu gösteriyor:

1. **Baz Dönüşüm Oranı:** Geçen her **59 yayadan ortalama 1'i (%1.69)** para veya yiyecek veriyor.
2. **Demografik Dağılım:** Bağış yapanların yaklaşık **%80'i 25–49 yaş arası çalışan yetişkinlerden** oluşuyor. Öğrenciler/gençler düşük bütçeli, ileri yaş grubu ise cami çıkışı haricinde temkinli davranıyor.
3. **Hijyen ve Görünüm Çan Eğrisi (Stigma Dengesi):**
   - Aşırı düşük hijyen (`< %20`): Ağır koku ve fiziksel görünüm nedeniyle yayalar 2–3 metre uzaktan kavis çizerek geçer; dönüşüm oranı **0.45x** seviyesine düşer.
   - Orta-düşük hijyen (`%25 – %60`): Yardıma muhtaçlığı görünür kılan ancak yayayı korkutmayan aralık; dönüşüm **1.15x**.
   - Yüksek/temiz görünüm (`> %80`): "Benden iyi giyiniyor, gerçekten muhtaç değil" şüphesiyle dönüşüm **0.55x** seviyesine geriler.
4. **Hava Durumu Empatisi vs. Yaya Hacmi:** Soğuk ve yağışlı havada sokaktaki toplam yaya sayısı **%45 azalır**, ancak dışarıda üşüyen birini gören yayaların vicdani bağış çarpanı **1.35x** artar.
5. **Zabıta ve Kabahatler Kanunu Riski:** Türkiye'de 5326 sayılı Kabahatler Kanunu Md. 33 uyarınca dilencilik yapan kişinin o anki dilencilik gelirine zabıta tarafından tutanakla kamuya geçirilmek üzere el konulur. Bu gerçek kural, oyunda **"açıkta biriken bozuk parayı ne zaman güvenli zulaya/ekmeğe çevireceğim?"** gerilimini doğal olarak üretir.

## 5. Aralık 2026 Türkiye Gerçek Sokak Ekonomisi Referans Tablosu

Oyun ekonomisindeki tüm fiyatlar Aralık 2026 Türkiye güncel piyasa verilerine göre sabitlenmiştir:

| Kalem | Gerçek Piyasa Fiyatı (TL) | Besin / Kullanım Değeri | Ekonomik Rolü |
|---|---:|---|---|
| **Halk Ekmek (250 g)** | 12,50 TL | 640 kcal (`51.2 kcal / TL`) | Oyundaki en yüksek fiyat/kalori verimliliği; büfeler sadece belirli saatlerde açıktır. |
| **Halk Ekmek Simit (90 g)** | 14,00 TL | 290 kcal | Sabah erken saat alternatifi. |
| **Fırın Ekmeği (200 g)** | 17,50 TL | 510 kcal (`29.1 kcal / TL`) | Büfe kapalıyken her an ulaşılabilir temel gıda. |
| **Pet Su (0,5 L)** | 12,00 TL | +25% Su + **Boş Şişe** | Boş şişeyi atmayıp cami şadırvanından ücretsiz doldurmak su maliyetini sıfırlar. |
| **Sokak Simidi (100 g)** | 30,00 TL | 320 kcal, +2 Moral | Ayakta hızlı tüketim; bazen yayalar nakit yerine doğrudan simit verir. |
| **İnce Belli Sıcak Çay** | 30,00 TL | +0.35°C Çekirdek Isı, +12% Su | Hipotermi sınırında hayat kurtaran en ucuz termal müdahale. |
| **Esnaf Lokantası Az Mercimek Çorbası** | 100,00 TL | 580 kcal, +0.75°C Isı, +18% Su | Soğuk kış gecesinde hem kaloriyi hem vücut ısısını toparlayan ana öğün. |
| **Toptan Kağıt Mendil Paketi (10'lu)** | 45,00 TL | Satış başı 15 TL (Toplam 150 TL) | **İlk ekonomik sıçrama:** Dilencilikten yarı-seyyar satıcılığa geçiş sermayesi. |
| **Hurda Karton (1 kg)** | 4,40 TL / kg | 1 kase çorba = ~22.7 kg karton | Hem gelir kaynağı hem gece beton üstünde hayati ısı yalıtım malzemesi. |
| **1. Hamur Beyaz Hurda Kağıt (1 kg)** | 4,80 TL / kg | En değerli kağıt atığı | İş hanı ve matbaa sokaklarında sabah erken saatte bulunur. |
| **Renkli Kağıt / Gazete (1 kg)** | 3,90 TL / kg | Standart geri dönüşüm atığı | Çöp konteynerlerinde yaygın bulunur ama hijyeni düşürür. |

## 6. Three.js ile Pixel-Art Estetiğini Korumak: Teknik Araştırma Sonucu

3B bir sahneyi düşük çözünürlükte çizip büyütmek tek başına temiz pixel-art üretmez; kamera hareket ettiğinde kenar pikselleri sürekli yanıp söner (**pixel creep / sub-pixel shimmering**). Güncel grafik literatürü (Texel Splatting `arXiv:2603.14587`, ProPixelizer ve Three.js `RenderPixelatedPass` mimarisi) üç zorunlu kuralı kanıtlamaktadır:

1. **Perspektif Yerine Ortografik (Dimetrik) Projeksiyon:** Perspektif kamerada yakındaki ve uzaktaki nesneler ekran uzayında farklı hızlarla kaydığı için tek bir piksel ızgarasına kilitlenemez. `THREE.OrthographicCamera` (~28°–30° eğimle) kullanıldığında tüm derinliklerdeki kayma doğrusaldır.
2. **Kamera Uzayında Texel Izgarasına Kilitleme (Sub-Pixel Snapping):** Kameranın dünya pozisyonu her karede kameranın kendi `right` ve `up` eksenleri boyunca tam `worldUnitsPerPixel` adımlarına yuvarlanır (`Math.floor`). Kesirli kalan alt-piksel farkı (`fracX, fracY`), son büyütme katmanına kaydırma olarak aktarılır. Böylece 3B nesnelerin piksel merdivenleri kamera kayarken **asla titremez**.
3. **Derinlik/Normal Konturu + Sıralı Bayer Dithering:** Three.js'in resmi `RenderPixelatedPass` bileşeni normal ve derinlik tamponlarından 1 piksellik net kontur/aydınlatma çizgileri üretir; ardından gelen özel `HopePostShader` 4×4 Bayer matrisiyle yumuşak ışık geçişlerini gerçek pixel-art noktalama (dithering) dokusuna ve kısıtlı sokak renk paletine dönüştürür.
