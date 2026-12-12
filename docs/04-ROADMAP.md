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
- [ ] Geri dönüş paketi, kayıt uyumluluğu, karar sorumlusu ve kurtarma adımları prova edildi.

### Yayın sırasında ve sonrasında

- [ ] Önce sınırlı dağıtımda T01, T02 ve T04'ü tekrarla. Yeni başlangıç ve kayıtlı devam akışını ayrı ayrı doğrula.
- [ ] İlk 30 dakikada açılış hatalarını, eksik kaynakları ve kayıt şikâyetlerini izle. Ölçüm altyapısı yoksa başlangıçta ve süre sonunda aynı kontrolleri elle tekrarla.
- [ ] Kayıt kaybı, tekrarlanabilir açılış çökmesi veya ilerleme engeli görülürse dağıtımı durdur. Etkilenen kayıtları koru. T12'de doğrulanan uyumlu sürüme dön. Uyumluluk belirsizse eski sürümün yeni kayıtların üzerine yazmasını önle.
- [ ] Geri dönüşten sonra temiz ve kayıtlı profilde açılışı yeniden doğrula. Sorun giderilince başarısız senaryoyu ve temel oynanış rotasını tekrar çalıştır.
- [ ] Dağıtımı tamamlamadan önce sürüm kararını ve kalan riskleri kaydet. Güncel oyun özetine yalnızca gözlenen özellikleri, gerçek kontrol adlarını ve doğrulanan kayıt davranışını taşı.
