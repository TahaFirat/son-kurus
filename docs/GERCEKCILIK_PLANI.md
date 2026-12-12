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
- Dünya için metre, saniye ve kilogram kullan. Tek bir 60 Hz simülasyon döngüsü kur. Çizim kareleri arasında konumları yumuşat. Basit çarpışma şekilleriyle zemin, kaldırım, engel ve temasları çöz.
- Mevcut 30 blok, 12 durak, görevler ve kayıtlar korunacak. WebGL açılamazsa mevcut piksel çizimi aynı dünya verisini kullanacak.

## 2. İlk öncelik — Trafik ve ses

1. Otomobil, taksi, dolmuş, kamyonet ve otobüse farklı hızlanma, frenleme, dönüş ve takip davranışları ver. Duruş mesafesini hız ve yol ıslaklığına bağla. Tekerlek dönüşünü kat edilen yoldan hesapla.
2. Her araç için rölanti, yük altındaki motor, lastik ve ıslak zemin katmanlarını ayır. Özgün veya lisansı doğrulanmış kayıtlar kullan. Aynı sesin üst üste binmesini ve döngü noktalarındaki tıklamaları önle.
3. Dinleyiciyi karaktere bağla. Yaklaşma, uzaklaşma ve perde değişimini bağıl hızdan üret. İçeri girildiğinde dış sesleri kıs ve tizlerini yumuşat. Kamera kaydırmak tek başına motor sesini değiştirmesin.
4. Otobüsün yaklaşması, kapısının açılması ve kalkması yolculuk sistemiyle aynı tarifeyi kullansın. Binmeden önce ücret, bekleme ve varış saati görülsün.

## 3. İkinci öncelik — Kedi ve yayalar

- Kedi için omurga, baş, kulaklar, kuyruk ve dört eklemli bacak zinciri oluştur. Patiler yere bastığı sürece temas noktalarını sabitle. Adım uzunluğu, hız ve gövde ağırlığı birlikte değişsin.
- Davranışları merak, güven, açlık, gürültü ve yağış yönlendirsin. Kedi durup dinleyebilsin, gerinebilsin, temizlenebilsin, sığınak arayabilsin veya güven kazandığında yaklaşabilsin.
- Sıçramadan önce çömelme, havada ağırlık merkezinin izlediği yay ve inişte bacakların esnemesi ayrı evreler olsun. Ulaşılamayan yüzeylere atlama başlatma.
- Yayalar işe, durağa veya dükkâna yürüsün. Geçitte trafikle birbirlerine yol versinler. Görüş alanından çıkmak konumlarını sıfırlamasın.

## 4. Doğa ve hayatta kalma dengesi

| Sistem | Dünyadaki karşılığı | Oyuncunun seçimi |
|---|---|---|
| Saat ve mevsim | Güneş açısı, gölge, gün uzunluğu, dükkân saatleri ve son sefer | Gün ışığına ve mesaiye göre rota kurmak |
| Rüzgâr ve yağış | Aynı rüzgâr yağmuru, bayrakları, dumanı ve kıyıdaki dalgaları etkiler | Açık iskeleyle korunaklı sokak arasında seçim yapmak |
| Zemin | Su birikir, gölgede geç kurur, soğukta tutuş azalır | Daha kısa veya daha güvenli yolu seçmek |
| Beden | Yük, tempo, ıslak giysi, açlık, susuzluk ve uyku birbirini etkiler | Eşya bırakmak, dinlenmek, su almak veya çalışmak |
| Geçim | Ücret, kira, ulaşım ve öğün giderleri aynı fiyat dönemine dayanır | Vardiya sonunda elde kalacak parayı hesaplamak |

Sayısal değerler uygulanmadan önce seçilen şehir, mevsim ve fiyat dönemi belirlenecek. Kaynak, tarih, birim ve oynanış için yapılan ayarlar denge tablosunda tutulacak. Beden ve ekonomi modelleri yaklaşık olacak. Gerçek dünyayla birebir eşleşme garantisi verilemez.

**Zaman kararı.** Mevcut akışta bir gerçek saniyede yaklaşık 4,86 oyun dakikası geçiyor. Önerim, yürürken ve araçlar hareket ederken zamanı 1:1 ilerletmek. Çalışma, uyku, yolculuk ve bekleme sırasında oyuncu süreyi görüp zamanı ileri alabilecek. Bu sırada hava, ihtiyaçlar ve seferler de ilerleyecek. Böylece birkaç sokak yürümek saatler tüketmeyecek.

## 5. Uygulama sırası ve kabul ölçütleri

| Aşama | Teslim ve kontrol |
|---|---|
| A — İskele denemesi | Tek durak, kuru ve yağışlı hava, iki araç ve bir kedi. Aynı sahnenin önceki ve yeni hâlini sesli karşılaştır. |
| B — Hareket ve ses | Beş araç tipi, yayalar, geçitler ve duraklar. Duran araçta lastik sesi kesilsin. Kamerayı hareket ettirince kedi kaymasın. Patinin yerdeki kayması en fazla bir görüntü pikseli olsun. |
| C — Günlük yaşam | Aynı başlangıç ve kararları 30, 60 ve 120 FPS’de çalıştır. Varış saati, para ve ihtiyaçlar aynı kalsın. Kayıt yüklenince hava ve seferler devam etsin. |
| D — Altı semt | 390×844 ve 1440×900 görüntülerini, kulaklık ve telefon hoparlörünü kontrol et. Beş dakikalık yoğun trafik ölçümünde masaüstünde 60, düşük donanımlı mobilde en az 30 FPS hedefle. |

Onay sonrası ilk teslim A aşaması olacak. Sokak sesi ve kedi hareketi değerlendirilmeden diğer semtlere geçilmeyecek.
