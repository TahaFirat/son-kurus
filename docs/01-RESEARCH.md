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
| [CHANGE – A Homeless Survival Experience](https://store.steampowered.com/app/926140/CHANGE_A_Homeless_Survival_Experience/) | Değişken şehir düzeni, barınma seçenekleri, itibar ve dostluklar. | İlk işletme değişse bile Lale’ye ulaşılabilsin. Farklı başlangıçlarla beş oyuncudan en az dördü iki dakika içinde kendi başına ilk konuşmayı açabilsin. |
| [Hobo: Tough Life](https://store.steampowered.com/app/632300/Hobo_Tough_Life/) | Kışa hazırlanma, karakterlerin güvenini kazanma ve birbirine bağlanan öyküler. | Fırıncı Feride, güven 3 olduğunda indirimin nedenini ilk alışverişte söylesin. Oyuncu ertesi sabah fiyat değişimini ve sebebini açıklayabilsin. |

## Önerilen ilk genişleme · Akşam barınağa yetişmek

1. **Sabah** Nermin, barınağın açılmasına ne kadar kaldığını söyler. “Yakında nerede çalışabilirim?” seçeneği en yakın fırını ve çalışma süresini gösterir. Oyuncu mevcut hedefini değiştirmeden öneriyi kapatabilir.
2. **Gündüz** Feride’nin tepsilerini taşımak mevcut kuralla 50 dakika, ₺35 ve 1 itibar demektir. Onaydan önce tahmini bitiş saati ve barınağa dönüş bilgisi görünür. İşe yetecek dayanıklılık yoksa en yakın bankı sormak mümkündür.
3. **Akşam** tahmini varış 21.00 veya sonrasına denk geliyorsa oyuncu yürümeye başlamadan uyarılır. Barınak köpek kabul etmiyorsa bu da yola çıkmadan görünür. Oyuncunun parası ve zamanı yalnızca seçtiği eylem için değişir.
4. **Ertesi sabah** güven indirimi devam eder. Günlük yardım hakları yenilenir. Yeni bir kalıcı ilişki alanı eklemeden önce mevcut güven ve günlük kayıtlarıyla bu deneyim sınanabilir.

İlk kullanılabilirlik denemesinde yolu tarif etmeden “Bu geceyi kapalı bir yerde geçirmek istiyorsun” de. Oyuncunun ilk seçimini, kapalı bir eylemin nedenini anlayıp anlamadığını ve yardım aldığı kişiye nasıl döndüğünü kaydet. Beş kişiden dördü yardım almadan bir sonraki adımı tarif edebiliyorsa aynı akışı ikinci mahallede dene. Bunlar önerilen hedeflerdir. Kullanıcı denemesi yapılmadı.
