# Son Kuruş · Proje ağacı

```text
bubir/
├── README.md
├── docs/
│   ├── PROJE.md
│   └── TESTLER.md
├── index.html
├── package.json
├── package-lock.json
├── vite.config.ts
├── tsconfig.json
├── tests/smoke.mjs
└── src/
    ├── main.ts
    ├── core/
    │   ├── GameEngine.ts
    │   └── SaveManager.ts
    ├── data/GameContent.ts
    ├── audio/ProceduralAudio.ts
    ├── graphics/
    │   ├── ProceduralTextures.ts
    │   ├── Scene25D.ts
    │   ├── HopePostShader.ts
    │   └── WeatherSystem.ts
    ├── entities/ActorRig.ts
    ├── world/StreetGenerator.ts
    ├── ui/UIManager.ts
    └── styles/ui.css
```

Ağaç oyunun kullandığı dosyaları gösterir. Önceden gelen `public/assets` ve `src/engine` mutfak paketi korunur. Sahne ve sesler çalışma anında üretildiği için bu paket derlemeye katılmaz.
