# Son Kuruş · Piksel arayüz, hareket ve etkileşim tasarımı

**T-04 · 13 Aralık 2026 · Ana oyun · `1.0.0-c14525889ef95f67`**

[Oyun özeti](01-RESEARCH.md) · [Teknik sözleşme](02-ARCHITECTURE.md) · [Kabul testleri](04-ROADMAP.md)

**Tasarım hedefi** · Bir yaya önümden geçerken ayaklarının kaldırımda kaldığını, hangi kişiye seslendiğimi ve kararımın bana neye mal olacağını anlayabilmeliyim.

“Mevcut” başlıkları kaynakta veya oturumda görülen davranışı anlatır. “Öneri” başlıkları sonraki uygulama için tasarım kararlarıdır.

## Mevcut ekranlar ve kontroller

| Amaç | Klavye | Ekran ve dokunma |
|---|---|---|
| Başlamak | Menüde odak bir düğmede değilken Boşluk veya E, geçerli kayda devam eder. Boş profilde tamirci ile başlar. | “Yeni Oyun” geçmiş seçimini açar. Mevcut ilerleme varsa üzerine yazma uyarısı önce gelir. |
| Yürümek ve koşmak | A/D veya yön tuşları. Shift ile koş. | Sokağa dokun, hareket kolunu kullan veya haritadan blok seç. Kolu sonuna kadar itmek koşma isteği verir. Sürüklemek kamerayı kaydırır. |
| Yakındaki yeri kullanmak | E veya Boşluk ilk çevre eylemini çalıştırır. | `#actions` içinde konuşma, inceleme, ısınma, dinlenme, tamir veya sefer eylemi çıkar. |
| Bir yayaya seslenmek | H uygun yaya arar. | `#ask` adı ya da “Birine yaklaş” metnini gösterir. Piksel görünümünde doğrudan yayaya da dokunulabilir. |
| Hedefi izlemek | M haritayı, J günlüğü açar. Aynı tuş ilgili sayfadan çıkar. | Haritada blok adı yürümeyi, “Bin” seferi başlatır. Yürürken `#walk` kalan metreyi ve “Dur” eylemini gösterir. |
| Durdurmak | Esc otomatik yürüyüşü keser. Normal oyunda molayı açar. | “Duraklat” üzerinden görünüm değişir, kaydedip menüye dönülebilir. |
| Yakınlığı değiştirmek | Artı, eksi ve 0. | `#zoomControls` içinde Uzak, Orta ve Yakın kademeleri bulunur. |

İlk kapıda Lale ile konuşmak için **Konuş · Çiçekçi Lale → Çiçekçi Lale · Tekir nerede? → yanıt** yolunu izle. İşletme başlığı başlangıca göre değişir. Harf harf gösterim açıksa metne veya cevaplara ilk dokunuş devam eden repliği tamamlayabilir. Ayarlardaki “Anında” metni tek seferde gösterir.

## Mevcut görsel dil

[ui.css](../src/styles/ui.css) içindeki renk ve yazı rollerini koru. [Dialogue](../src/ui/Dialogue.ts) portreleri ve [UIManager](../src/ui/UIManager.ts) simgeleri keskin kenarlı SVG kullanıyor. Piksel dokusunu simge, portre, çerçeve ve logoda sürdür. Karşılıkları ve uzun Türkçe metinleri sistem yazısıyla göster.

| Rol | Mevcut değer | Uygulama |
|---|---|---|
| Ana zemin ve panel | `--ink #151327`, `--surface #24223c` | Koyu dış çerçeve ve sabit panel başlığı |
| Düğme ve çizgi | `--blue #353552`, `--line #686484` | İkincil seçimler ve bölüm ayırıcılar |
| Metin | `--paper #fff1cd`, `--muted #c7c4d8` | Replik ve ikincil açıklama. Düz panelde sırasıyla yaklaşık 13,67 ve 9,00 kontrast oranı |
| Odak ve sonuç | `--mint #90e2c1` | 3 px odak halkası, 2 px boşluk. `#ask` üzerindeki `#203f46` zeminde yaklaşık 7,43 kontrast oranı |
| Vurgu ve hata | `--gold #ffcb70`, `--danger #ffa191` | Hedef ve hata vurgusu. Seçili düğmede fiilî dolgu `#ffca6d`, yazı `#311e2c` |
| Tipografi | `--logo` için Pixelify Sans, `--ui` için Segoe UI, system-ui, Arial, sans-serif | Kök 16 px ve 1,45 satır yüksekliği. Replik 1,04 rem. Saat ve bakiye sabit genişlikli rakamlar kullanır. |

Kontrast değerleri düz renklerin göreli parlaklığından hesaplandı. Yarı saydam yüzeyler, efektler ve gerçek ekran ayrıca incelenmeli. [WCAG 2.2 metin kontrastı](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) uyarınca normal metinde en az 4,5:1, büyük metinde 3:1 hedefle. Etkileşimler için proje hedefi [geliştirilmiş hedef boyutuna](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html) uygun 44 × 44 CSS pikselidir.

## Öneri · Aynı noktadaki eylemleri ayır

### Lale ile otobüs aynı durakta

**Mevcut sorun.** Tekir’in yeri söylenince ilk blokta `x < −3,6` için `site` değeri `stop` olur. Otobüs seçeneğinin açıldığı `x < −4,35` bölgesi bu aralığın içinde kalır. `#actions` şu an yalnız ilk eylemi gösterir. Haritadan binmek mümkündür.

**Önerilen davranış.** İki eylem de uygunsa ana düğmede “Durak seçenekleri” yazsın. E, Boşluk ve dokunma aynı küçük paneli açsın. Başlık “İskele · 1. blok” olsun. İlk açılışta seçim çalışmasın.

| Satır | İkinci satır | Seçim sonrası |
|---|---|---|
| Lale ile konuş | Tekir nerede? | Önceki karara ait replik açılır. Karar tekrar verilmez. |
| Otobüs seferleri | Bilet ₺6 · Bekleme 8 dk | Güncel bekleme gösterilir. Varış seçilene kadar ödeme alınmaz. |
| Sokağa dön | — | Başlangıç konumuna ve aynı düğmeye dönülür. |

Sekiz dakika 06.02 örneğidir. Görüntüdeki bilgi `busWait` üzerinden yenilenir. Tek uygun eylem varsa doğrudan açılır. Seferin geçerliliği son seçim anında tekrar denetlenir. Harita ve tabela aynı ücreti ve varış saatini göstermeli.

### Sevgi’den yardım istedikten sonra

**Mevcut sorun.** `closest` bugün yardım istenen kişiyi listeden çıkarır. Oysa o kişiyle yiyecek paylaşılabilir veya ona yol sorulabilir. Piksel görünümünde kişiye dokunmak kimliğini doğrudan seçer. 3B görünümde bu seçim yolu bağlı değildir.

**Önerilen davranış.** Konuşulabilir olmayı yardım hakkından ayır. H önce menzildeki konuşulabilir kişiyi seçsin. Yakında kimse yoksa “Birine yaklaş” eylemi seçtiği kişiyi yürüyüş bitene kadar korusun. Aynı uzaklıktaki kişiler arasında seçim sürekli değişmesin. Kişi geçide girdiyse yaklaşma iptal edilsin. Araya giren biri konuşmayı devralmasın.

| Durum | Gösterilecek metin | Kullanılabilir işlemler |
|---|---|---|
| İlk temas | “Sevgi ile konuş” | Para veya yiyecek iste, paylaş, yol sor, ayrıl |
| Yiyecek isteği reddedildi | “Sevgi bugün yardım edemedi. 2 dakika geçti.” | Sonucu oku ve sokağa dön. Para ve çanta değişmez. |
| Aynı gün yeniden konuşma | “Bugün Sevgi’den yardım istedin.” | Paylaşım hakkı açıksa öğünü adıyla göster. Yol tarifi ve ayrılma açık kalır. |
| Son öğünü paylaşma | “Son simidini paylaşacaksın. 2 dakika geçecek.” | Paylaş veya vazgeç. Vazgeçme saati ve çantayı değiştirmez. |
| Kişi geçide girdi | “Sevgi karşıya geçiyor. Kaldırımda tekrar konuşabilirsin.” | Yaklaşma kesilir. Günlük hak korunur. |

Son öğün uyarısı ve kişiye özgü yeni metinler öneridir. İlk konuşmada maddi durumla ilgili alaycı işaret, kırmızı ceza veya ret sesi kullanma. Oyuncunun bir kişiye yardım etmesi ertesi gün karşılık alacağını garanti etmemeli.

### Yola çıkmadan önce süreyi göster

- **Paket** · “Paketi al · 5 dk” altında “Teslimata en geç 21.50’de başla. Teslim 10 dk sürer.” yazsın. Mevcut kabul sınırı 21.45’ten öncedir. Önceki “Bugün 22.00’ye kadar” metni tek başına son işlem süresini gizliyor.
- **Barınak** · Saat 06.21’de “17.00’de açılır”, 20.59’da “Giriş 21.00’de kapanır”, 21.00’de “Bugün giriş kapandı” yazsın. Köpek veya hijyen engelini ayrı satıra koy.
- **Tarif** · “Barınak · İskele 2. blok · 24 m sola” ile “Tarif edilen yere yürü” birlikte görünsün. Mevcut hedef değişecekse önce açıkla. Varışta yürüyüş düğmesi kalksın ve kapının eylemi erişilebilir olsun.

## Öneri · Ayak temasını ve görünürlüğü koru

1. **Sabit referans kullan.** Piksel görünümünde oyuncu ile yayanın ayak çizgisini kamera kaymasından arındırarak ölç. Geçit ve dönüş dışında aynı şeritte aynı zemine basan kişi, oyuncu yaklaşınca dikey yer değiştirmemeli. Adım atan ayakkabının iki çizim pikseline kadar kalkması gövdenin sıçramasıyla karıştırılmamalı.
2. **Örtülme ile kaybolmayı ayır.** Oyuncu, şemsiye veya aracın arkasında kalan yayanın kimliğini takip et. Aynı karede görünür listede bulunup bulunmadığına bak. Örtü kalktığında doğru konumda devam etmeli. Sohbet simgesi yanlış kişiye atlamamalı.
3. **Geçidi ayrı değerlendir.** Yaya yola adım attığında derinlik beklenen biçimde değişir. 3B kök, basan ayak ve gölgeyi aynı yol yüzeyiyle karşılaştır. Kaldırım sınırında gölgenin kişiden önce aşağı inmesi veya havada kalması kusur sayılır.
4. **Kamerayı bağımsız dene.** Aynı geçişi sabit kamera, yürüyüş takibi, ani yön değişimi ve üç yakınlık düzeyinde tekrarla. [Yan kamera](../src/graphics/StreetCamera.ts) görüntüyü piksel ızgarasına oturtur. Sadece bu kamerada görülen titreme için yuvarlama ve örnekleme sırasını incele.
5. **Konuşmada hareketi durdur.** Seçili kişi son karede yüzünü oyuncuya çevirsin. Başka bir yaya yaklaşınca konumu değişmesin. Panel kapanınca kendi adım ritmine dönsün. Hızlı açıp kapatma ikinci bir gövde ya da gölge üretmesin.

## Yerleşim ve erişilebilirlik kabulü

| Alan | İncelenecek davranış |
|---|---|
| 390 × 844 | Tek sütunlu yanıtlar. `#ask` ile `#walk` aynı anda etkin olmasın. Son seçeneğe panel içinden erişilsin. Metin taşmasın. |
| 619 × 550 | Canlı denemede altı üst menü düğmesi 44 × 44, “Sevgi ile konuş” 148 × 44, Lale eylemi 254 × 52 ölçüldü. Uzun işletme adını ve kayıt uyarısını birlikte tekrar dene. |
| 844 × 390 | Yatay telefonda hareket kolu ve sağ eylem alanı güvenli kenar boşluklarında kalmalı. Kısa yükseklikte yakınlık düğmelerini ayrıca dene. |
| 1366 × 768 ve 1920 × 1080 | Günlükte liste ve ayrıntı birlikte görülsün. Klavye ipuçları eylemlerin önüne geçmesin. Oda hedefi ve görev başlığı okunabilsin. |

- `#notice` etkin olduğunda `#route` geçici olarak gizlenir. Bildirim bitince hedef geri gelmeli. `#saveError` içindeki “Yeniden dene” konuşma seçimine veya başka bir eyleme dönüşmemeli.
- Panel açıldığında odak görünür bir kontrole geçmeli. Tab ve Shift+Tab panelde kalmalı. Esc bir adım geri gitmeli. 768 px altında günlük ayrıntısından listeye dönüşü ayrıca sına.
- `.reply` içinde ekran okuyucu için tam metin ve `aria-hidden` görsel kopya var. DOM özetinde iki metin görülebilir. Gerçek sesli okumada cümlenin bir kez duyulduğunu ayrıca doğrula.
- “Ortam”, “Konuşma” ve “Geri bildirim” seviyelerini tek tek sıfırla. “Araç →” ve “← Araç” ipuçları sessizde de kalsın. Hareket azaltmada replikler eksiksiz ve anında görünsün.
- “İskele”, “Çiçekçi”, “Yokuş”, “₺1.500” ve “GERİ DÖNÜŞÜM DEPOSU” ile %200 büyütmeyi dene. Görünmeyen yatay taşmayı `overflow:hidden` ile gizlemek başarı sayılmaz.
