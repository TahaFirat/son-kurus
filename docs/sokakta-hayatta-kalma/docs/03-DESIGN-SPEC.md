# 03 · Oyun Tasarımı, Gerçek Dünya Formülleri ve UX Spesifikasyonu

**Sürüm 2.0 · 13 Aralık 2026 · Mekanik, Denge ve Arayüz Tasarım Dokümanı**

## 1. Çekirdek Oynanış Döngüsü: Sıfırdan Ayakta Kalmaya 5 Basamak

Oyuncu bir kış başlangıcında (`Aralık, dış sıcaklık 4°C – 9°C, gece -2°C`) cebinde **15 TL**, üzerinde ince bir ceket (`0.55 clo`), yarı aç (`950 kcal`) ve gidecek yeri olmadan sokağa düşer. Oyun soyut "seviye atlama" yerine gerçek sokak ekonomisinin **5 somut hayatta kalma basamağı** üzerinden ilerler:

1. **Basamak 1 — Hayatta Kalma ve Dilencilik (Gün 1–3):** Doğru saatte doğru noktada oturarak dilenmek, zabıtaya yakalanmadan ilk `12,50 TL` ile Halk Ekmek almak, cami şadırvanından su içip el-yüz yıkamak, gece donmamak için `2 kg` kuru karton ve yağmur almayan bir saçak altı bulmak.
2. **Basamak 2 — Geri Dönüşüm ve Çuval Ekonomisi (Gün 3–7):** Hırdavatçıdan `35 TL`'ye büyük boy hurda çuvalı alıp taşıma kapasitesini `8 kg`'dan `22 kg`'a çıkarmak; esnaf kapanışlarında karton (`4,40 TL/kg`) ve ofis kağıdı (`4,80 TL/kg`) toplayarak düzenli günlük gelir kurmak.
3. **Basamak 3 — Yarı-Seyyar Satıcılık (Gün 6–12):** `45 TL` sermaye biriktirip toptancıdan 10'lu kağıt mendil paketi veya su kolisi almak. Dilencilik yerine mendil satmak hem yaya dönüşüm oranını **1.8 katına** çıkarır hem de onur/moral (`morale`) kaybını durdurur.
4. **Basamak 4 — Esnaf Güveni ve Günlük Yevmiye (Gün 10–18):** Hijyeni `%65` üzerinde tutup Esnaf Çarşısı'nda güven (`trust >= 50`) kazanarak lokantada akşam bulaşıkçılığı veya fırında un taşıma yevmiyesi (`günlük 650 TL + 1 öğün sıcak çorba`) almak.
5. **Basamak 5 — Kayıtlı Hayata Dönüş (Final Hedefi):** Pansiyon/bekar odası depozitosunu (`4.500 TL`) ve temiz iş kıyafetini tamamlayıp düzenli işe kabul edilerek sokaktan kurtulmak.

## 2. Matematiksel Simülasyon Formülleri

### 2.1 Termal Denge ve Vücut Sıcaklığı ($\Delta T_{\text{core}}$)
Her oyun dakikasında ($\Delta t = 1/60\text{ saat}$) hissedilen çevre sıcaklığı $T_{\text{eff}}$ rüzgar soğuğu ve kapalı/saçak altı korumasıyla hesaplanır:
$$T_{\text{eff}} = T_{\text{air}} - (1 - S_{\text{rüzgar}}) \cdot 0.35 \cdot V_{\text{rüzgar}} + B_{\text{ısı\_kaynağı}}$$

Etkin kıyafet yalıtımı ($I_{\text{eff}}$), ıslaklık yüzdesi ($w \in [0, 1]$) arttıkça yarıya kadar düşer:
$$I_{\text{eff}} = \frac{I_{\text{clo}} + I_{\text{karton\_zemin}}}{1 + 1.0 \cdot w}$$

Termonötr denge sıcaklığı $T_{\text{denge}} = 27^\circ\text{C} - 14.5 \cdot I_{\text{eff}}$ olarak tanımlanır.
- Eğer $T_{\text{eff}} < T_{\text{denge}}$ ise saatlik ham ısı kaybı:
  $$L_{\text{ısı}} = \frac{T_{\text{denge}} - T_{\text{eff}}}{18 \cdot (0.4 + I_{\text{eff}})} \quad (^\circ\text{C / saat})$$
- **Titreme Savunması:** $32.0^\circ\text{C} \le T_{\text{core}} < 35.8^\circ\text{C}$ ve $\text{kcal} > 250$ iken vücut titreme termogeneziyle ısı kaybının `%75`'ini telafi eder, ancak karşılığında saatte **ek `140 – 260 kcal`** yakar. Kalori `250 kcal` altına düştüğü an titreme durur ve vücut sıcaklığı hızla düşer.

### 2.2 Yaya Başına Dilencilik Karar Fonksiyonu
Mahalleden geçen her yaya ajanının (`Passerby`) bağış yapma olasılığı:
$$P(\text{bağış}) = 0.0169 \times M_{\text{yaş}} \times M_{\text{hijyen}} \times M_{\text{duruş}} \times M_{\text{hava}} \times M_{\text{mahalle}}$$

| Çarpan | Koşul ve Katsayılar | Gerçek Dünya Gerekçesi |
|---|---|---|
| **$M_{\text{yaş}}$** | Çalışan 25–49 yaş: `1.55x` · Genç/Öğrenci: `0.55x` · Yaşlı: `0.85x` (Cami önünde `1.40x`) | Saha çalışmalarında bağışçıların %80'ini 25–49 yaş grubu oluşturur. |
| **$M_{\text{hijyen}}$** | `< %20`: `0.45x` · `%20–%35`: `0.95x` · `%35–%65`: `1.15x` · `> %80`: `0.55x` | Koku/kaçınma eşiği ile "muhtaç görünmeme" şüphesi arasındaki sosyolojik çan eğrisi. |
| **$M_{\text{duruş}}$** | Sessiz Oturuş: `0.90x` · Karton Dövizli: `1.15x` · Sözlü İsteme: `1.45x` · Mendil Satışı: `1.85x` | Sözlü isteme geliri artırır ama zabıta riskini `2.2x` büyütür ve morali yıpratır. |
| **$M_{\text{hava}}$** | Açık: `1.00x` · Soğuk/Yağmurlu: `1.30x` · Karlı: `1.45x` | Sert havada yaya sayısı azalsa da empati katsayısı yükselir. |

## 3. Mahalleler ve Saatlik Sokak Dinamiği

| Mahalle | Yaya Yoğunluğu (Saatlik) | Zabıta Riski | Öne Çıkan İmkanlar ve Tehlikeler |
|---|---:|---:|---|
| **1. Cumhuriyet Meydanı ve Cami Önü** | 140 – 380 kişi/saat | **Yüksek (%28/saat)** | Namaz çıkışlarında yüksek bağış, ücretsiz **Cami Şadırvanı** (su doldurma + el-yüz yıkama), Halk Ekmek büfesi. Zabıta devriyesi çok sık. |
| **2. Esnaf Çarşısı ve Fırınlar Sokağı** | 90 – 240 kişi/saat | Orta (%14/saat) | Fırın, Çorbacı, Çay Ocağı. Akşam `20:00–22:00` arası dükkan önlerinde bol **kuru karton** çıkar; `21:30`'da lokanta arka kapısı ve bulaşık yevmiyesi fırsatı. |
| **3. Sanayi Kenarı ve Hurda Deposu** | 25 – 70 kişi/saat | Düşük (%4/saat) | Dilencilik verimsizdir; ancak **Hurda Alım Deposu** (kg başı nakit tartım), çuval/el arabası satıcısı ve metal/kağıt atıkları buradadır. |
| **4. Altgeçit ve Belediye Kış Barınağı** | 40 – 110 kişi/saat | Düşük (%6/saat) | Altgeçit yağmurdan korur ama rüzgar tüneli etkisi yapar (`-2°C`) ve gece gasp riski (`%18`) taşır. **Belediye Barınağı** `19:30–21:00` arası kabul yapar (sıcak uyku + akşam çorbası + duş; hurda çuvalı içeri alınmaz). |

## 4. Görsel Dil: Three.js Pixel-Art + Net HiDPI Arayüz

### 4.1 3B Piksel Sahne Kuralları
- **Sanal Çözünürlük:** `pixelSize = 4` (1280×720 pencerede `320×180` piksel ızgarası).
- **Kamera Açısı:** Dimetrik ortografik sokak koridoru (`eğim: 28°`, `yatay açı: 24°`). Oyuncu kaldırım derinliğinde (`Z` ekseni) ve sokak boyunca (`X` ekseni) serbestçe yürür; bina saçaklarının altına girerek yağmurdan fiziksel olarak korunabilir.
- **Işık ve Atmosfer:** Gündüz soğuk kış güneşi keskin pikselli gölgeler düşürür; akşam `17:30`'dan itibaren fırın ve çorbacı vitrinlerinden sokağa sıcak kehribar (`#FFB347`) ışık yayılırken, açık alanlar soğuk çelik mavisine (`#1E2D3D`) bürünür. Bu renk kontrastı oyuncuya **nerenin sıcak, nerenin dondurucu olduğunu** metin okumadan hissettirir.

### 4.2 Arayüz (HUD) Renk ve Tipografi Sistemi
Sahne pikselli olsa da tüm kullanıcı arayüzü bileşenleri sahne ölçeklemesinden bağımsız, keskin sistem tipografisiyle (`"Inter", "Segoe UI", system-ui, sans-serif`) çizilir:

| Değişken | Hex Kodu | Kullanım Yeri |
|---|---|---|
| `--ui-bg` | `#101820` | Ana HUD çubukları ve diyalog arka planı (%94 opaklık) |
| `--ui-panel` | `#1C2935` | Seçenek düğmeleri, envanter kartları ve defter panelleri |
| `--ui-border` | `#314659` | 2 px keskin piksel-uyumlu çerçeve çizgisi |
| `--ui-text` | `#FFF4DA` | Birincil okunabilir sıcak kırık beyaz metin (Kontrast > 13:1) |
| `--ui-muted` | `#A9BAC6` | Saat, hava sıcaklığı, ağırlık ve ikincil açıklamalar |
| `--ui-action` | `#FFD166` | Etkileşim tuşu (`[E]`), aktif seçim ve TL para vurgusu |
| `--ui-cold` | `#6CD4FF` | Çekirdek sıcaklık `< 35.5°C` ve ıslaklık uyarısı |
| `--ui-danger` | `#FF6B6B` | Hipotermi, zabıta tehlikesi ve kritik açlık (`< 350 kcal`) |
| `--ui-good` | `#8CE99A` | Güven artışı, ısınma ve başarılı gelir bildirimleri |

### 4.3 Ekran Yerleşimi ve Kontroller
1. **Üst Durum Şeridi (HUD):**
   - Sol: **Mahalle Adı**, **Saat (`08:15 · Gün 1`)**, **Hava ve Hissedilen Sıcaklık (`Yağmurlu · 4.2°C`)** ve `[Saçak Altı / Açık Alan]` rozeti.
   - Orta: **5 Hayati Gösterge** — `Vücut Isısı (36.8°C)`, `Enerji (kcal)`, `Su (%)`, `Hijyen (%)`, `Moral (%)` ve `Islaklık (%)`.
   - Sağ: **Cüzdan (`Açık: 15,00 TL | Zula: 0,00 TL`)**, **Yük (`0.0 / 8.0 kg`)** ve `[N] Defter` / `[Kaydet]` düğmeleri.
2. **Alt Sokak Eylem Çubuğu:**
   - Yakındaki nesneye göre bağlamsal `[E] Etkileşim` (ör. *Halk Ekmek Büfesi*, *Çöp Konteyneri Ara*, *Şadırvanda Yıkan*, *Hurda Tart ve Sat*) + her yerde erişilebilir hızlı sokak komutları: `[B] Otur ve Dilen`, `[C] Karton Döviz Seç`, `[Z] Zulaya Para Aktar`, `[R] Dinlen / Uyu`, `[1–4] Mahalle Değiştir`.
3. **Girdi Güvenliği ve Erişilebilirlik:**
   - Diyalog veya Defter açıkken oyun saati ve sokak hareketi duraklar.
   - Pencere odağı kaybolduğunda (`blur` / `visibilitychange`) basılı kalan tüm hareket tuşları sıfırlanır.
   - Dilencilik sırasında hareket tuşuna (`A`/`D` veya Sol/Sağ) basmak hataya yol açmaz; karakter kontrollü şekilde ayağa kalkıp dilenme modundan çıkar.
