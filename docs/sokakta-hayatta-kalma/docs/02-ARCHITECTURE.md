# 02 · Teknik Mimari: Three.js Pixel-Art Boru Hattı ve Simülasyon Çekirdeği

**Sürüm 2.0 · 13 Aralık 2026 · Uygulama ve Sistem Mimarisi**

## 1. Mimari Özeti

Önceki yapıdaki çift başlı görüntü katmanı (`PixelStreet` + `Scene25D` + belirsiz `enable3D()`) kaldırılarak **tek, deterministik bir simülasyon çekirdeği** (`GameEngine`) ve **tek bir Three.js Ortografik Pixel-Art görüntüleme boru hattı** (`PixelRenderer`) etrafında birleştirilmiştir.

Temel mimari ilke şudur:
- **Simülasyon Çekirdeği (`src/core/`)** Three.js veya DOM'dan tamamen bağımsızdır; saniye/dakika adımlarıyla fizyoloji, termodinamik, yaya bağış olasılığı, zabıta riski ve ekonomiyi saf TypeScript tipleriyle hesaplar.
- **Grafik Katmanı (`src/graphics/` ve `src/entities/`)** simülasyon durumunu (`GameState`) okur, 3B alçak-poligon sokak sahnesini `320×180` (veya dinamik `pixelSize = 4`) iç çözünürlükte piksel-kilitli olarak çizer.
- **Arayüz Katmanı (`src/ui/`)** düşük çözünürlüklü WebGL tuvalinin üstünde tam ekran çözünürlüğünde (HiDPI HTML/CSS) çalışır; böylece Türkçe diyaloglar, vücut sıcaklığı (`36.8°C`) ve ekonomik veriler göz yormadan cam gibi okunur.

```mermaid
flowchart LR
    Input["Klavye / Fare / Dokunmatik"] --> Main["src/main.ts · Oyun Döngüsü"]
    Data["WorldData & GameContent"] --> Engine["GameEngine · Fizyoloji & Ekonomi"]
    Main --> Engine
    Engine <--> Save["SaveManager · Sürümlü LocalStorage"]
    Engine --> UI["UIManager · Dialogue · Notebook"]
    UI -->|"Eylem (Action)"| Engine
    Engine --> Scene["StreetScene · WeatherSystem · Traffic · ActorRig"]
    Textures["ProceduralTextures · NearestFilter"] --> Scene
    Scene --> Renderer["PixelRenderer · Ortho Texel-Snap"]
    Renderer --> Pass1["RenderPixelatedPass · Normal/Depth Kenar"]
    Pass1 --> Pass2["HopePostShader · 4x4 Bayer Dither & Hipotermi"]
    Engine --> Audio["ProceduralAudio · Web Audio Sentezleyici"]
```

## 2. Klasör ve Dosya Sorumlulukları

| Dosya Yolu | Sorumluluk | Dışa Aktarılan Ana Yapılar |
|---|---|---|
| `src/main.ts` | Sabit zaman adımlı (`dt`) kare döngüsü, odak kaybı girdi sıfırlama (`resetInput`), sahne-motor senkronizasyonu | `bootstrapGame()` |
| `src/core/GameEngine.ts` | BMR kalori hesabı, `T_core` ısı transferi, titreme termogenezi, ampirik dilencilik zar atışı, zabıta kontrolü, envanter ve zaman | `GameEngine`, `GameState`, `GameAction`, `BeggingPosture` |
| `src/core/SaveManager.ts` | Şema sürüm kontrolü (`SCHEMA_VERSION = 2`), yapısal doğrulama, yedekli yazma ve bozuk kayıt kurtarma | `SaveManager` |
| `src/data/WorldData.ts` | Aralık 2026 TL fiyatları, besin/kıyafet/hurda tanımları, 4 mahalle profili, saatlik yaya ve sıcaklık eğrileri | `ITEMS`, `NEIGHBORHOODS`, `ECONOMY_CONSTANTS` |
| `src/data/GameContent.ts` | Esnaf, zabıta, diğer sokak sakinleri ve lokanta arka kapısı karşılaşmaları, koşul-sonuç ağaçları | `ENCOUNTERS`, `DialogueNode`, `Choice` |
| `src/graphics/PixelRenderer.ts` | `OrthographicCamera`, kamera-uzayı texel kilitleme, alt-piksel kaydırma, `EffectComposer` + `RenderPixelatedPass` | `PixelRenderer` |
| `src/graphics/HopePostShader.ts` | 4×4 Bayer dithering, renk kuantizasyonu ve hipotermi/yorgunluk görsel geri bildirimi sağlayan GLSL shader | `HopePostShader` |
| `src/graphics/ProceduralTextures.ts` | Harici görsel dosyası gerektirmeyen `NearestFilter` piksel dokuları (asfalt, kaldırım, tuğla, tabela, karton) | `ProceduralTextures` |
| `src/graphics/StreetScene.ts` | Mahalle binaları, saçak altı korunma bölgeleri (`isShelteredAt`), dükkan vitrin ışıkları, şadırvan, konteyner ve karton yatak | `StreetScene` |
| `src/graphics/WeatherSystem.ts` | Saatlik sıcaklık (°C), rüzgar hızı, yağmur/kar parçacıkları ve ıslak asfalt yansıma çarpanı | `WeatherSystem` |
| `src/graphics/Traffic.ts` | Sokaktan geçen piksel-art 3B araçlar (dolmuş, kamyonet, otomobil, zabıta devriyesi) ve far konileri | `TrafficSystem` |
| `src/entities/ActorRig.ts` | Eklemli 3B piksel oyuncu modeli (yürüme, titreme, oturarak dilenme) ve demografik yaya kalabalığı (`Crowd`) | `ActorRig`, `CrowdManager` |
| `src/audio/ProceduralAudio.ts` | Web Audio API tabanlı rüzgar, yağmur, trafik uğultusu, bozuk para sesi, düdük ve hipotermi kalp atışı | `ProceduralAudio` |
| `src/ui/UIManager.ts` | Üst hayatta kalma göstergeleri, alt sokak eylem çubuğu, kayan olay bildirimleri | `UIManager` |
| `src/ui/Dialogue.ts` | Karakter portreli, klavye ve dokunmatik uyumlu, çift tıklama korumalı konuşma/seçim paneli | `DialogueUI` |
| `src/ui/Notebook.ts` | Mahalle istihbaratı, esnaf güven durumu, açık büfe/barınak saatleri ve aktif hedefleri tutan defter | `NotebookUI` |

## 3. Three.js Pixel-Art Boru Hattı (Sıfır Titreme Matematiği)

### 3.1 Ortografik Texel Kilitleme (`PixelRenderer.ts`)
Kamera oyuncu karakterini (`targetPos`) takip ederken piksel kenarlarının yüzmemesi için kamera pozisyonu dünya uzayında değil, **kameranın kendi görüntü uzayında (view-space basis)** kuantize edilir:

1. Düşük çözünürlüklü tampon boyutları hesaplanır:
   $$W_{\text{low}} = \lfloor W_{\text{screen}} / P \rfloor, \quad H_{\text{low}} = \lfloor H_{\text{screen}} / P \rfloor$$
   Burada $P = 4$ (varsayılan `pixelSize`).
2. Ortografik frustum genişliği $F_w = \text{right} - \text{left}$ ve yüksekliği $F_h = \text{top} - \text{bottom}$ için düşük çözünürlüklü tek bir pikselin dünya uzayındaki karşılığı:
   $$\Delta_x = \frac{F_w}{\text{zoom} \cdot W_{\text{low}}}, \quad \Delta_y = \frac{F_h}{\text{zoom} \cdot H_{\text{low}}}$$
3. Kameranın sabit yönelim matrisinden birim eksen vektörleri ($\mathbf{R}$ sağ, $\mathbf{U}$ yukarı, $\mathbf{F}$ ileri) çıkarılır. Yumuşatılmış hedef nokta $\mathbf{T}$ bu eksenlere izdüşürülür:
   $$t_x = \mathbf{T} \cdot \mathbf{R}, \quad t_y = \mathbf{T} \cdot \mathbf{U}, \quad t_z = \mathbf{T} \cdot \mathbf{F}$$
4. İzdüşümler tam texel adımlarına kilitlenir ve kesirli alt-piksel farkı ayrılır:
   $$q_x = \lfloor t_x / \Delta_x \rfloor \cdot \Delta_x, \quad q_y = \lfloor t_y / \Delta_y \rfloor \cdot \Delta_y$$
   $$\text{sub}_x = \frac{t_x - q_x}{\Delta_x} \cdot P, \quad \text{sub}_y = \frac{t_y - q_y}{\Delta_y} \cdot P$$
5. Kameranın dünya konumu $\mathbf{C} = q_x \mathbf{R} + q_y \mathbf{U} + (t_z + D)\mathbf{F}$ olarak atanır; $(\text{sub}_x, \text{sub}_y)$ değeri ise WebGL tuvaline alt-piksel dönüşümü olarak uygulanır. Bu yöntem hem kameranın kaymasını 60 FPS akıcılığında tutar hem de 3B modellerin üzerindeki her pikseli kaya gibi sabitler.

### 3.2 `RenderPixelatedPass` ve `HopePostShader` Zinciri
1. **`RenderPixelatedPass(pixelSize, scene, camera, { normalEdgeStrength: 0.35, depthEdgeStrength: 0.45 })`:**
   - Sahneyi `1 / pixelSize` çözünürlükte çizer.
   - Komşu pikseller arasındaki normal vektörü kırılmalarından **aydınlık iç kenarlar** (piksel-art highlight), derinlik sıçramalarından ise **koyu dış konturlar** üretir.
2. **`HopePostShader` (Özel `ShaderPass`):**
   - **4×4 Bayer Sıralı Dithering:** Noktasal sokak lambası ışıklarının yumuşak gradyanlarını klasik 16-bit piksel noktalama desenine çevirir.
   - **Renk Kuantizasyonu:** Kanal başına renk seviyelerini sınırlayarak gerçek piksel-art palet bütünlüğü sağlar.
   - **Fizyolojik Görsel Geri Bildirim:** `uCold` ($T_{\text{core}} < 35.5^\circ\text{C}$ iken 0'dan 1'e çıkar) ekran köşelerinde dithered buz mavisi vinyet oluşturur; `uStarving` ($\text{kcal} < 400$ iken) doygunluğu düşürüp kontrastı sertleştirir.

### 3.3 Doku ve Malzeme Kuralları
Sahnedeki hiçbir dokuda bulanık filtrelemeye izin verilmez:
- `texture.magFilter = THREE.NearestFilter`
- `texture.minFilter = THREE.NearestFilter`
- `texture.generateMipmaps = false`
- `texture.colorSpace = THREE.SRGBColorSpace`
- Malzemelerde yumuşak PBR yansıması yerine keskin ışık basamakları üreten `THREE.MeshToonMaterial` (3 basamaklı `DataTexture` gradient map ile) ve gölge haritasında `THREE.BasicShadowMap` (keskin pikselli gölge kenarları için!) kullanılır.

## 4. Veri Modelleri ve Durum Sözleşmesi

```typescript
export interface PhysiologyState {
  coreTempC: number;      // Normal: 36.8°C, Hipotermi < 35.0°C, Kritik < 29.5°C
  caloriesKcal: number;   // Maks rezerv: 2800 kcal, Başlangıç: 950 kcal, Titreme eşiği > 250 kcal
  hydrationPct: number;   // 0..100%
  fatiguePct: number;     // 0..100% (Yükseldikçe hız ve ikna düşer)
  hygienePct: number;     // 0..100% (Dilencilik çan eğrisini ve esnaf kabulünü belirler)
  wetnessPct: number;     // 0..100% (5°C'de %100 ıslaklık yalıtımı yarıya indirir)
  moralePct: number;      // 0..100% (Umut/irade; sıfırlanırsa dilencilik ve iş araması kilitlenir)
}

export interface EconomyState {
  pocketCashTL: number;   // Açıkta duran para (Zabıta yakalarsa el konulabilir!)
  hiddenCashTL: number;   // Ayakkabı içi / gizli zula (Tek seferde en fazla 150 TL saklanır)
  cardboardKg: number;    // 4.40 TL/kg — aynı zamanda >= 2 kg ise gece yalıtım altlığı
  scrapPaperKg: number;   // 4.80 TL/kg beyaz/karışık kağıt
  recyclableKg: number;   // 8.50 TL/kg metal kutu / pet
  maxCarryKg: number;     // Başlangıç: 8 kg, Çuval ile: 22 kg, Hurda El Arabası ile: 65 kg
}
```

## 5. Kayıt Yaşam Döngüsü ve Güvenlik Bütçesi

1. **Sürümlü Şema (`SaveManager.ts`):** Her kayıt `{ version: 2, savedAtISO, checksum, state }` zarfıyla `localStorage` altına yazılır. Yazma öncesinde mevcut geçerli kayıt `backup` anahtarına kopyalanır.
2. **Doğrulama (`validateState`):** `NaN`, `Infinity`, negatif nakit, tanımsız mahalle kimliği veya aralık dışı vücut sıcaklığı tespit edilirse bozuk kayıt reddedilir ve yedek kayıt önerilir.
3. **XSS ve DOM Güvenliği:** Diyalog, defter ve bildirim bileşenlerinde dış metinler `innerHTML` yerine `textContent` ve güvenli DOM düğümleriyle işlenir.

## 6. Performans Bütçeleri

| Metrik | Hedef Eşik | Teknik Güvence |
|---|---:|---|
| Masaüstü Kare Süresi (1920×1080, `pixelSize=4`) | p95 ≤ 16.7 ms (60 FPS) | İç çizim tamponu yalnızca `480×270` pikseldir; dolgu hızı (fill-rate) maliyeti 16 kat düşüktür. |
| Mobil Kare Süresi (390×844, `pixelSize=3`) | p95 ≤ 33.3 ms (30+ FPS) | Tek yönlü gölge haritası (`1024×1024 BasicShadowMap`), paylaşımlı geometri ve doku havuzu. |
| Mahalle Geçişinde Bellek Artışı | ≤ %3 | Mahalle değişiminde dinamik mesh'ler `geometry.dispose()` ile temizlenir, prosedürel dokular önbellekten (`Map`) yeniden kullanılır. |
| Giriş Tepki Gecikmesi (Diyalog & Eylem) | ≤ 50 ms | Simülasyon adımı O(1) karmaşıklığındadır; diyalog seçimlerinde tek-seferlik kilit (`actionLock`) çift tetiklemeyi önler. |
