# Sokakta Hayatta Kalma — Three.js Pixel-Art & Gerçekçi Yaşam Simülasyonu

Dilencilikten başlayıp hurda/karton toplama, yarı-seyyar mendil satıcılığı ve günlük esnaf yevmiyesi üzerinden kayıtlı hayata tutunma mücadelesini konu alan; **gerçek dünya fizyolojisi (BMR, hipotermi, ıslaklık, su dengesi)**, **ampirik yaya dönüşüm oranları** ve **Aralık 2026 Türkiye sokak ekonomisi fiyatlarıyla** dengelenmiş Three.js 3B Pixel-Art oyun projesi.

## Paket İçeriği

```text
sokakta-hayatta-kalma/
├── README.md
├── package.json                 # Three.js + TypeScript + Vite bağımlılıkları
├── tsconfig.json                # Katı (strict) TypeScript yapılandırması
├── vite.config.ts               # Geliştirme ve üretim derleme ayarları
├── index.html                   # Vite ana giriş sayfası ve HiDPI arayüz kabuğu
├── standalone-preview.html      # Kurulumsuz (npm gerekmeden) tarayıcıda anında çalışan sürüm
├── docs/
│   ├── 01-RESEARCH.md           # Akademik fizyoloji, dilencilik sosyolojisi ve 2026 fiyat araştırması
│   ├── 02-ARCHITECTURE.md       # Three.js Orthographic Texel-Snapping + Simülasyon teknik mimarisi
│   ├── 03-DESIGN-SPEC.md        # Matematiksel formüller, mahalle dengeleri ve UX/HUD spesifikasyonu
│   └── 04-ROADMAP.md            # Üretim fazları, denge doğrulama hedefleri ve T01-T14 test planı
└── src/
    ├── main.ts                  # Ana oyun döngüsü, girdi güvenliği ve sahne-motor köprüsü
    ├── core/
    │   ├── GameEngine.ts        # BMR/MET kalori, hipotermi/titreme, dilencilik ve zabıta motoru
    │   └── SaveManager.ts       # Sürümlü, bütünlük doğrulamalı ve yedekli kayıt sistemi
    ├── data/
    │   ├── WorldData.ts         # Aralık 2026 TL fiyatları, eşyalar, 4 mahalle ve saatlik eğriler
    │   └── GameContent.ts       # Esnaf, zabıta, barınak ve sokak karşılaşmaları / diyalog ağaçları
    ├── graphics/
    │   ├── PixelRenderer.ts     # OrthographicCamera + Texel-Space Sub-Pixel Snapping + RenderPixelatedPass
    │   ├── HopePostShader.ts    # 4x4 Bayer dithering, renk kuantizasyonu ve hipotermi vinyet shader'ı
    │   ├── ProceduralTextures.ts# NearestFilter prosedürel piksel-art sokak, bina ve tabela dokuları
    │   ├── StreetScene.ts       # 3B mahalle mimarisi, saçak altı yağmur koruması ve dinamik ışıklar
    │   ├── WeatherSystem.ts     # Gerçekçi sıcaklık (°C), rüzgar soğuğu ve 3B yağmur/kar parçacıkları
    │   └── Traffic.ts           # Far konili piksel-art araç trafiği ve zabıta devriye aracı
    ├── entities/
    │   └── ActorRig.ts          # Eklemli 3B piksel oyuncu karakteri ve demografik yaya kalabalığı
    ├── audio/
    │   └── ProceduralAudio.ts   # Web Audio API prosedürel rüzgar, yağmur, para, düdük ve kalp atışı
    └── ui/
        ├── UIManager.ts         # Piksel sahneden bağımsız net HiDPI Türkçe HUD ve eylem çubuğu
        ├── Dialogue.ts          # Çift tıklama korumalı, klavye uyumlu konuşma ve seçim ekranı
        └── Notebook.ts          # Sokak istihbaratı, esnaf güven durumu ve hayatta kalma defteri
```

## Hızlı Başlangıç

### Seçenek 1: Tam Geliştirme Ortamı (Vite + TypeScript)
Bilgisayarınızda Node.js (v18+) kuruluysa klasör içinde şu komutları çalıştırın:

```bash
npm install
npm run dev
```

Tarayıcınızda `http://localhost:5173` adresini açın. Üretim paketi almak için `npm run build` komutunu kullanabilirsiniz.

### Seçenek 2: Hızlı Önizleme (`standalone-preview.html`)
İnternet bağlantısı olan herhangi bir bilgisayarda `npm install` beklemek istemiyorsanız yerel bir statik sunucuyla (ör. `npx serve .` veya `python3 -m http.server 8080`) `standalone-preview.html` dosyasını açarak Three.js Pixel-Art sahnesini ve hayatta kalma mekaniklerini doğrudan deneyimleyebilirsiniz.

## Kontroller

- **`A / D` veya `W / S` (Ok Tuşları):** Sokak boyunca ve kaldırım derinliğinde yürü (bina saçaklarının altına girerek yağmurdan korun!)
- **`E`:** Yakındaki noktayla etkileşime gir (Halk Ekmek, Şadırvan, Fırın, Çorbacı, Çöp Konteyneri, Hurdacı, Barınak)
- **`B`:** Olduğun yerde kaldırıma otur / dilenme modunu aç-kapat
- **`C`:** Dilencilik yaklaşımını değiştir (*Sessiz Oturuş* → *Karton Döviz* → *Sözlü İsteme* → *Mendil Satışı*)
- **`Z`:** Açıktaki bozuk parayı gizli zulaya aktar (Zabıta el koymasına karşı korur, maks. 150 TL)
- **`R`:** Kaldırımda / saçak altında dinlen ve kestir (`2 kg+` kuru karton varsa altına serer)
- **`N`:** Hayatta Kalma Defterini aç / kapat
- **`1 - 4`:** Mahalleler arası yürüyerek geçiş yap (*Meydan & Cami*, *Esnaf Çarşısı*, *Sanayi & Hurda*, *Altgeçit & Barınak*)
- **`M`:** Prosedürel ortam seslerini aç / kapat
