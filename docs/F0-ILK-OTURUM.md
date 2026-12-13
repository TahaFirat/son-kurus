# Son Kuruş · İlk oturum

13 Aralık 2026 · 1.0.0-6fe488c0e24bc190 · Ana oyun, index.html

## Tekrarlama adımları

1. Aynı paketi boş bir tarayıcı profilinde aç. Ana menü piksel görünümünde başlar. “Devam Et” pasiftir ve “Kayıt yok” yazar. “Sokakta Hayatta Kalma” ayrı oyundur.
2. Menüde odak başka düğmeye geçmeden Boşluk tuşuna bas. Tamirci olarak İskele, 1. blokta başlarsın. İlk kayıt o anda oluşur. Gün 1, saat 06.00, ₺60 ve henüz verilmemiş Tekir kararı beklenir. Saatin yanında “✓ Kaydedildi 06:00” görünür.
3. Yürümeden “Konuş · Çiçekçi Lale” düğmesine bas veya Boşluk kullan. Kapı başlığı rastgele seçilen işletmedir. Metin akıyorsa bitmesini bekle. “Çiçekçi Lale · Tekir nerede?” seçeneği iki yanıt açar.
4. “Tekir durağın altında” yanıtı Lale’yi soldaki durağa yönlendirir. Diğer yanıtta kapıda kalır. Karar sokağa dönerken kaydolur. J ile görev günlüğünü aç. “✓ Tamamlandı · Tekir nerede?” satırını seç ve notu karşılaştır.
5. Sayfayı yenile. “Devam Et · Gün 1” ile dön ve günlüğü tekrar aç. İkinci denemede ayrı bir temiz profil kullan. Mevcut oyuncunun kaydını silme.

A/D veya sağ ve sol oklarla yürü. E veya Boşluk ile etkileşime gir. M haritayı, J günlüğü, Esc mola ekranını açar. Oynarken yaklaşık 10 saniyede bir ve sekme gizlenirken kayıt alınır. Konuşmanın açılması tek başına bir karar kaydetmez.

## Gözlemler

AgentRelay ile aynı paketin 8572 ve 8573 portlarındaki bağımsız depolarında iki kez kayıtsız menüden başlandı. İkisinde de ilk işletme fırındı. Birinci oturumda ilk yanıt, ikinci oturumda ikinci yanıt seçildi. İki günlükte de görev tamamlandı. İlkinde yenileme sonrası tamamlanma tekrar görüldü. Tarayıcı tanılamasında hata çıkmadı.

Otomatik tekrar için `npm test` çalıştır. `tests/smoke.mjs` başlangıç kaydını, E ve Boşluk girişlerini, iki kararı ve geri yüklenen notu kontrol eder. `window.__GAME_DEBUG__.checkpoint` kayıt durumunu ve oyun içi zamanı gösterir.

## Doğrulanmayanlar

Bağımsız ikinci kişi tekrarı, fiziksel oyun kumandası, dokunmatik cihaz, ses kalitesi ve 3B görünümde baştan sona konuşma rotası bekliyor.

## Engeller

AgentRelay ekranı 619 × 550, piksel oranı 1,25 ve dokunmatik giriş kapalıydı. Paket kontrolünde 12 görünüm ve boyut birleşimi açıldı, yenilendi ve çerçeveye sığdı. Hedef cihaz profilleri eşleşmediği için yayın onayı alınmadı.
