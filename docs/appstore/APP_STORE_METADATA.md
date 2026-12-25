# Son Kuruş — App Store Connect Yayın ve Hızlı Onay Paketi

Bu belge, **Apple App Store Review** sürecinden ilk seferde ve en hızlı şekilde onay almak için gereken tüm alanları, yanıtları ve yükleme adımlarını içerir.

---

## 1. App Store Connect Genel Bilgiler

- **Bundle ID:** `com.sonkurus.game` *(Xcode & App Store Connect'te aynı olmalı; istersen `capacitor.config.ts` ve `ios/App/App.xcodeproj` üzerinden kendi domain'inle değiştirebilirsin)*
- **SKU:** `son-kurus-ios-001`
- **Primary Language:** Turkish (`tr`) *(İsteğe bağlı olarak English (U.S.) eklenebilir)*
- **Primary Category:** Games → **Simulation**
- **Secondary Category:** Games → **Role Playing**
- **Content Rights:** Contains no third-party copyrighted content (tüm görseller, piksel çizimler ve prosedürel müzikler özgündür).

---

## 2. Mağaza Metinleri (Türkçe — Ana Dil)

- **App Name (max 30 karakter):** `Son Kuruş`
- **Subtitle (max 30 karakter):** `İstanbul Yaşam Simülasyonu`
- **Promotional Text (max 170 karakter):**
  `Cebinde birkaç kuruşla yağmurlu bir İstanbul akşamında başla. Barınak bul, işlerde çalış, sokak dostları edin ve kendi odanın anahtarından zirveye yürü.`
- **Keywords (max 100 karakter, boşluksuz virgülle):**
  `istanbul,hayatta kalma,yaşam simülasyonu,piksel,pixel art,offline,rpg,ekonomi,sokak,kariyer`
- **Description:**
  ```text
  Yağmurlu bir İstanbul gecesinde, cebinde yalnızca birkaç kuruşla yeni bir başlangıç yap.

  Son Kuruş; gerçekçi hayatta kalma mekaniklerini sıcak bir piksel-art İstanbul atmosferiyle birleştiren, tamamen çevrimdışı tek oyunculu bir yaşam simülasyonudur.

  ÖNE ÇIKAN ÖZELLİKLER
  • Yaşayan İstanbul Semtleri: İskele, Çarşı, Park, Hanlar, Sahil ve Zirve — her biri kendine özgü dükkânlar, otobüs durakları, sokak karakterleri ve günlük olaylarla dolu 6 semt.
  • Gerçekçi Hayatta Kalma: Tokluk, hijyen, umut, vücut sıcaklığı ve dayanıklılık dengesini koru. Yağmurda ıslanma, kış soğuğu, varil ateşinde ısınma, bank veya kartonla uyuma ve hastalık risklerine karşı akıllı kararlar ver.
  • Sıfırdan Zirveye Kariyer: Günlük işler, fırın ve seyyar tezgâh vardiyaları, balıkçılık, hurda toplama, evrak tamamlama, kendi odanı kiralama, dükkân açma ve Boğaz rezidansına kadar uzanan uzun soluklu ilerleme.
  • Dört Mevsim & Dinamik Şehir: Sonbahar, kış, ilkbahar ve yaz döngüsü; günlük İstanbul gündemleri, hafta içi/hafta sonu ritmi ve 24 farklı gece hikâyesi.
  • 4 Başlangıç Hikâyesi & Kalıcı Ayrıcalıklar: Farklı karakter geçmişleriyle tekrar tekrar oyna, başarımlarla yeni kalıcı ayrıcalıklar aç.
  • Reklamsız ve Çevrimdışı: İnternet bağlantısı gerekmez, hesap açma zorunluluğu yoktur, veri toplamaz.
  ```

---

## 3. Mağaza Metinleri (English — Secondary Localization)

- **App Name:** `Son Kurus`
- **Subtitle:** `Istanbul Pixel Life Simulator`
- **Promotional Text:**
  `Start on a rainy Istanbul evening with almost nothing. Survive the cold, work odd jobs, befriend neighbors, earn your own room key, and climb from the streets to the summit.`
- **Keywords:**
  `istanbul,survival,life sim,pixel art,offline,rpg,tycoon,homeless,indie,retro`
- **Description:**
  ```text
  Begin with just a few coins on a rainy Istanbul night.

  Son Kurus is a fully offline, single-player pixel-art life and survival simulation set across six living Istanbul districts.

  KEY FEATURES
  • Six Living Istanbul Districts: Explore the Pier, Bazaar, Park, Inns, Coast, and Summit — complete with passing ferries, buses, stray cats, shops, and daily city moods.
  • Deep Survival Mechanics: Manage hunger, hygiene, hope, warmth, and stamina through changing weather and four seasons. Warm up by fire barrels, find shelter before nightfall, and watch your health.
  • Climb from Street to Summit: Take daily shifts, fish at the pier, repair gear, gather documents, rent your own room, open a shop, and build a new life.
  • Offline & Private: No accounts, no ads, no tracking, and no internet required.
  ```

---

## 4. Hızlı Onay (First-Pass Approval) Kontrol Listesi

### A. Export Compliance (Otomatik Geçer!)
- `ios/App/App/Info.plist` içine `<key>ITSAppUsesNonExemptEncryption</key><false/>` eklendi. App Store Connect'te şifreleme sorusunu manuel doldurmana gerek kalmaz.

### B. App Privacy (App Store Connect → App Privacy)
- **"Do you or your third-party partners collect data from this app?"** → **No, we do not collect data from this app.**
- **Privacy Policy URL:** `https://tahafirat.github.io/son-kurus/privacy.html`
- **Support URL:** `https://tahafirat.github.io/son-kurus/support.html`

### C. Age Rating (Yaş Derecelendirmesi)
- Tüm şiddet/kumar/yetişkin içerik sorularına **None** işaretle.
- **Realistic / Cartoon Violence:** None
- **Alcohol, Tobacco, or Drug Use or References:** None
- **Simulated Gambling / Contests:** None
- **Medical/Treatment Information:** Infrequent/Mild *(klinik/soğuk algınlığı teması için)*
- Sonuç: **4+ veya 9+** (en hızlı onay alan güvenli kategori).

### D. App Review Information → Notes (Aynen Yapıştır!)
```text
Hello App Review Team,

Son Kuruş is a fully offline, single-player 2D pixel-art life simulation game bundled completely inside the app (no external web loading, no login required, no ads, no IAPs, and no data collection).

Quick Testing Guide:
1. Launch the app and tap "Yeni Oyun" (New Game) -> choose any of the 4 character origins.
2. Use the on-screen touch joystick (bottom-left) to walk left/right, and tap the golden action button (bottom-right) to enter buildings (such as BARINAK / Shelter or FIRIN / Bakery), talk to passersby, or interact with street objects.
3. Top-right buttons open Bag (Çanta), Career (Kariyer), District Map (Harita), Journal (Günlük), Audio toggle, and Pause Menu (Menü).
4. Supports both iPhone and iPad in portrait and landscape orientations.

Thank you for your review!
```
- **Sign-in required:** **HAYIR** (işaretleme!).

---

## 5. Ekran Görüntüleri (Hazır!)
`docs/appstore/screenshots/` klasöründe App Store Connect'in resmi ölçülerinde ekran görüntüleri hazırlandı:
- **iPhone 6.7" Display (`2796×1290`):** `iphone-6.7-2796x1290-01..04.png`
- **iPad Pro 13" Display (`2752×2064`):** `ipad-13-2752x2064-01..04.png`
- **App Icon (`1024×1024`, alfa kanalsız RGB):** `docs/appstore/AppIcon-1024.png` (ayrıca `ios/App/App/Assets.xcassets/AppIcon.appiconset/` içine gömülü)

---

## 6. App Store Review'a Gönderme (Mac Olmadan veya Mac İle)

### Seçenek A — Mac Olmadan (GitHub Actions `macos-latest` — Hazır Workflow!)
`.github/workflows/ios-appstore.yml` dosyası projeye eklendi. Sadece şu adımları yap:
1. Projeyi kendi GitHub repona pushla.
2. GitHub Repo → **Settings → Secrets and variables → Actions** altına Apple Developer bilgilerini ekle:
   - `APPLE_TEAM_ID` (10 karakterlik Team ID)
   - `APP_STORE_CONNECT_API_KEY_ID` (App Store Connect → Users & Access → Integrations → App Store Connect API)
   - `APP_STORE_CONNECT_ISSUER_ID`
   - `APP_STORE_CONNECT_API_PRIVATE_KEY` (`.p8` dosyasının içeriği)
   - `IOS_DIST_CERT_BASE64` (Distribution `.p12` sertifikasının Base64 hali)
   - `IOS_DIST_CERT_PASSWORD` (`.p12` şifresi)
   - `IOS_PROVISION_PROFILE_BASE64` (App Store Distribution `.mobileprovision` dosyasının Base64 hali)
3. GitHub → **Actions → Build & Upload iOS to App Store Connect → Run workflow** butonuna tıkla.
4. Yaklaşık 6–8 dakikada `.ipa` otomatik derlenip App Store Connect'e yüklenir; App Store Connect'te **Build'i seç → "Add for Review" → "Submit to App Review"** tıkla!

### Seçenek B — Mac / Xcode Üzerinden (2 Dakika)
```bash
npm install
npm run build
npx cap sync ios
npx cap open ios
```
Xcode açıldığında:
1. Sol panelde **App → Signing & Capabilities** → kendi **Team** hesabını seç.
2. Üst menüden **Product → Archive** → **Distribute App → App Store Connect → Upload**.
3. App Store Connect'te yüklenen build'i seçip **Submit for Review** butonuna bas.
