# API_CONTRACT.md

> **Durum:** `UNLOCKED` (Architect görevi tamamlanıp onaylandığında `LOCKED` olarak işaretlenir.)

## 1. Genel Kurallar
- Temel URL: `/api`
- İçerik Tipi: `application/json; charset=utf-8`
- Hata Formatı: `{ "error": { "code": "STRING_CODE", "message": "Açıklama" } }`

## 2. Paylaşılan TypeScript Tipleri
```typescript
// Architect ajanı bu bölümü görev öncesi doldurup kilitleyecektir.
```

## 3. Uç Noktalar (Endpoints)
| Metot | Yol | İstek Gövdesi | Yanıt (200/201) |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | — | `{ "ok": true }` |
