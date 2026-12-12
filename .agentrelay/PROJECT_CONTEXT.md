# PROJECT_CONTEXT.md

## Proje Adı
bubir

## Teknoloji Yığını
- **Frontend:** React + TypeScript + Vite + Tailwind CSS
- **Backend:** Node.js + TypeScript + Fastify + SQLite
- **Test / Lint:** `npm test`, `npm run typecheck`

## Kodlama Standartları ve Kurallar
1. Tüm paylaşılan API tipleri `.agentrelay/API_CONTRACT.md` ile birebir uyumlu olmalıdır.
2. Her ajan yalnızca kendi şeridine atanmış dosya glob kapsamındaki dosyaları değiştirir.
3. Yeni bir uç nokta veya veritabanı alanı gerekiyorsa doğrudan karşı katmanı bozmak yerine `HANDOFF_LOG.md` içinde `CONTRACT_CHANGE_REQUEST` notu bırakılır.
