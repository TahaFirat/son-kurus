# 04 · Uygulama Yol Haritası, Denge Doğrulama ve Test Planı

**Sürüm 2.0 · 13 Aralık 2026 · Üretim Fazları ve Kalite Güvence Planı**

## 1. Teslim Edilen Dikey Kesit (Vertical Slice) Kapsamı

Bu paketle birlikte yalnızca tasarım belgeleri değil, **tamamı çalışan modüler TypeScript + Three.js proje kaynak kodu (`src/`)** ve kurulumsuz test edilebilen **`standalone-preview.html`** teslim edilmiştir. Mevcut kod tabanında çalışan sistemler:

- **Three.js Ortografik Pixel-Art Sahnesi:** Kamera-uzayı texel kilitleme (sıfır piksel titremesi), `RenderPixelatedPass` derinlik/normal kenar konturları, `HopePostShader` 4×4 Bayer dithering + hipotermi vinyeti, `NearestFilter` prosedürel sokak dokuları, dinamik gece/gündüz ışıklandırması, yağmur/kar parçacıkları ve araç trafiği.
- **Gerçekçi Hayatta Kalma Çekirdeği:** Mifflin-St Jeor BMR + aktivite + titreme kalori denklemi, kıyafet `clo` + ıslaklık + karton altlık ısı transferi, ampirik `1/59` bazlı yaya dilencilik simülasyonu, Aralık 2026 Türkiye fiyatları, zabıta devriyesi ve el koyma mekaniği, 4 mahalle, diyaloglar, defter ve sürümlü kayıt sistemi.

## 2. Üretim Fazları (Tam Sürüme Giden Yol)

```mermaid
flowchart TD
    F1["Faz 1 · Çekirdek Simülasyon & Pixel-Art Boru Hattı (Tamamlandı)"] --> F2["Faz 2 · Mahalle İçerikleri & Yaya Yapay Zekası Derinleştirme"]
    F2 --> F3["Faz 3 · Sosyal Ağ, Mevsim Geçişi & Yevmiye/Meslek Zinciri"]
    F3 --> F4["Faz 4 · Telemetri, Monte Carlo Ekonomi Dengesi & Yayın"]
```

| Faz | Kapsam ve Geliştirme Kalemleri | Çıkış / Kabul Ölçütü |
|---|---|---|
| **Faz 1 · Çekirdek & Grafik** *(Mevcut Kod)* | Three.js `PixelRenderer`, `HopePostShader`, fizyoloji/ekonomi motoru, 4 temel mahalle, dilencilik + hurda + şadırvan + zabıta + barınak döngüsü. | Kamera hareketinde piksel yüzmesi 0; İlk 3 oyun günü baştan sona oynanabilir ve kayıttan hatasız döner. |
| **Faz 2 · İçerik & Kalabalık** | 25+ özgün esnaf/sokak karakteri diyaloğu, Cuma/pazar/maaş günü yaya dalgaları, el arabası fiziksel modeli ve gece hırsızlık/zulalama olayları. | Oyuncu her mahallede saat dilimine göre yaya ve gelir farkını defter yardımı olmadan gözlemleyebilir. |
| **Faz 3 · İlerleme & Kurtuluş** | Mendil/su seyyar tezgahından bulaşıkçılığa, inşaat/fırın yevmiyesine ve bekar odası kiralamaya uzanan 18 günlük tam kurtuluş senaryosu; hastalık/enfeksiyon tedavisi (Aile Sağlığı Merkezi / Belediye polikliniği). | Rastgele şansla değil, doğru kalori/ısı/sermaye yönetimiyle %70+ tekrarlanabilir kurtuluş rotası. |
| **Faz 4 · Cilalama & Dağıtım** | Steam / Web (itch.io) paketleme, oyun kumandası desteği, düşük donanım otomatik `pixelSize` adaptasyonu ve erişilebilirlik denetimi. | T01–T14 testlerinin tamamı masaüstü ve mobilde hatasız geçer. |

## 3. Gerçek Dünya Denge Doğrulama Matrisi (Monte Carlo Hedefleri)

Gerçekçi bir hayatta kalma oyununda en büyük risk, ekonominin ya "2 saatte zengin olma" ya da "ilk gece kaçınılmaz ölüm" uçlarına kaymasıdır. Denge değişikliklerinde aşağıdaki 4 gerçeklik testi korunmalıdır:

1. **Ekmek–Kalori Alt Sınırı:** Aktif yürüyen ve üşüyen bir oyuncunun günlük kalori ihtiyacı `~2.400 – 2.900 kcal`'dir. Bu, günde en az **4 adet Halk Ekmek (`50 TL`)** veya **2 Halk Ekmek + 2 Çorba (`225 TL`)** demektir.
2. **Dilencilik Saatlik Gelir Bandı:** İşlek saatte Cumhuriyet Meydanı'nda ortalama `240 yaya/saat × %1.69 baz × 1.15 çarpan ≈ 4.6 bağış/saat`. Bağış ortalaması `~15 TL` olduğunda saatlik brüt gelir **`65 – 85 TL`** bandındadır; zabıta riski ve ölü saatler düşüldüğünde günlük net dilencilik geliri **`220 – 380 TL`** aralığında kalmalıdır.
3. **Hurda Taşıma Fiziksel Sınırı:** Çuvalsız oyuncu tek seferde en fazla `8 kg` karton (`35,20 TL`) taşıyabilir ve bunu toplarken yaklaşık `280 kcal` yakar. Çuval (`35 TL`) ve el arabası (`420 TL`) yatırımı olmadan hurdadan yüksek gelir elde edilememelidir.
4. **Islak Gece Hipotermi Testi:** `2°C` yağmurlu gecede açıkta, kartonsuz ve `%80` ıslak kıyafetle uyuyan karakterin çekirdek sıcaklığı 3 oyun saati içinde `32.0°C` altına düşmeli (uyku otomatik bölünmeli); buna karşın saçak altında, kuru kıyafetle ve `2 kg` karton üstünde uyuyan karakter geceyi `35.6°C` üzerinde tamamlayabilmelidir.

## 4. Tekrarlanabilir Kalite ve Kabul Testleri (T01 – T14)

### 4.1 Fizyoloji ve Ekonomi Mantık Testleri

| Test ID | Senaryo | Beklenen Doğrulanabilir Sonuç |
|---|---|---|
| **T01** | Temiz başlangıçta hiçbir şey yemeden `4°C` havada 6 oyun saati otur. | Kalori BMR + titreme ile azalır; `T_core < 35.5°C` olduğunda titreme çarpanı devreye girer, `< 250 kcal` altında titreme kesilip `T_core` hızla düşer. |
| **T02** | Yağmur altında açık alanda 45 oyun dakikası bekle, ardından bina saçağı altına geç. | Açık alanda `wetnessPct` yükselir ve `I_eff` düşer; saçak altında `[Saçak Altı]` etiketi yanar ve ıslanma durur. |
| **T03** | Envanterde `0 kg` karton varken ve `2.5 kg` kuru karton varken beton zeminde 2 saat dinlen. | Karton varken zemin ısı kaybı en az %60 daha düşüktür. |
| **T04** | Cumhuriyet Meydanı'nda açıkta `90 TL`, gizli zulada `50 TL` varken zabıta yakalanma olayını tetikle. | Kabahatler Kanunu tutanağıyla yalnızca açıktaki `90 TL` müsadere edilir; gizli zuladaki `50 TL` korunur. |
| **T05** | Boş pet şişe envanterdeyken Cami Şadırvanı ile etkileşime gir. | Para harcanmadan su şişesi dolar ve el-yüz yıkama ile hijyen `%55` tavanına kadar yükselir. |
| **T06** | Çuval kapasitesi `8.0 kg` iken `8.0 kg` karton topla ve yeni konteyner ara. | Kapasite aşımı engellenir; kullanıcıya yük sınırı uyarısı verilir, `NaN` veya negatif ağırlık oluşmaz. |
| **T07** | Saat `21:15`'te Belediye Kış Barınağı kapısına git. | Kapı kapanış saati (`21:00`) geçtiği için kabul reddedilir ve oyuncuya gece alternatifleri (altgeçit/saçak altı + karton) bildirilir. |

### 4.2 Three.js Pixel-Art, Kayıt ve Arayüz Testleri

| Test ID | Senaryo | Beklenen Doğrulanabilir Sonuç |
|---|---|---|
| **T08** | Karakteri sokak boyunca yavaşça çapraz yürütürken bina pencere kenarlarını ve elektrik direklerini izle. | Ortografik texel-snapping sayesinde duran nesnelerin 1 piksellik kenar merdivenleri titremez veya yüzmez. |
| **T09** | `T_core` değerini `33.5°C` altına düşür. | `HopePostShader` ekran kenarlarında Bayer-dithered buzlanma vinyetini üretir, karakter rig'i titreme animasyonuna geçer ve kalp atışı sesi duyulur. |
| **T10** | Yürürken tarayıcı sekmesini değiştir (`Alt+Tab`), tuşu bırak ve geri dön. | `blur`/`visibilitychange` dinleyicisi girdiyi sıfırlar; karakter kendiliğinden yürümeye devam etmez. |
| **T11** | Diyalog seçeneğine art arda hızlı çift tıkla. | Seçim kilidi yalnızca tek eylem işler; para iki kez düşmez veya sonraki konuşma adımı atlanmaz. |
| **T12** | Kayıt al, sayfayı yenile (`F5`) ve kayıttan devam et. | Saat, mahalle, `T_core`, `kcal`, açık/zula TL, envanter ağırlıkları ve esnaf güven puanları birebir aynı yüklenir. |
| **T13** | `localStorage` içindeki ana kayıt JSON'unu elle boz ve sayfayı yenile. | Oyun çökmez; `SaveManager` bozuk veriyi reddedip son sağlam yedeği (`backup`) yükler veya güvenli yeni oyun onayı sunar. |
| **T14** | `1920×1080` masaüstü ve `390×844` mobil görünümde oyunu çalıştır. | Piksel oranı korunan 3B sahne keskin kalır (`image-rendering: pixelated`), Türkçe HUD metinleri taşmadan okunur. |
