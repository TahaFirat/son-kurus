# Son Kuruş · İskele akşamı

## Uygulama sırası

1. Ana menüde ayrı oyuna giden düğmeyi kaldır. Kaydı olan oyuncuya gün ve saatle devam seçeneği sun. Kaydı olmayan oyuncu doğrudan karakter seçebilsin. Mola ekranında rehberi katla.
2. On bir seferlik pencereyi kaldır. Bileti haritada tut, para yetmediğinde aynı uyarıyı her durakta tekrarlama. Yürüyüş ve kayıt davranışını koru.
3. Piksel sahnesinde otomobil, taksi, minibüs, kamyonet ve otobüsü yeniden çiz. 34 piksel boyundaki oyuncuya göre otomobil yaklaşık 32 piksel, otobüs yaklaşık 50 piksel olsun. Kaldırımı ve iki şeridi kamera yakınlığında da ayır. Vitrin, su ve akşam ışıklarını geliştir.
4. Dört akorun sürekli tekrarını özgün, boşluklu bir parçayla değiştir. Günün saatine ve yağmura göre düzenlemeyi değiştir. Müzik düzeyini ortamdan ayır, eski kayıtların üç kanalını koru.
5. Telefon ve masaüstünde açılışı, oyun içini, haritayı ve ses ayarlarını kontrol et. Motor, kayıt, ses ve HTTP testlerini çalıştır. Dağıtım paketini yeniden üret ve çalışan sayfanın hata kaydını incele.

## Tasarım dayanakları

[Android erişilebilirlik rehberi](https://support.google.com/accessibility/android/answer/7101858?hl=tr) dokunma alanları için en az 48 dp öneriyor. Web arayüzünde ana kontrollerin hedefi 48 CSS pikseli. [MDN ses sıralama örneği](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Advanced_techniques) doğrultusunda nota başlangıçları ses saatine göre önceden programlanacak.

## Dağıtım

Bu depoda Vite ve Python ile sunulan web sürümü var. Mağaza için ayrıca Android paketi, imza, cihaz testleri ve mağaza kaydı gerekiyor. Yayın ve satış sonuçları bu değişikliklerle doğrulanamaz.
