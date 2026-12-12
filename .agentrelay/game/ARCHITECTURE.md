---
title: "bubir — Oyun Mimarisi"
status: active
engine: three_webgl
updated: 2026-12-12
tags: [game-bible, architecture]
---

# Oyun Mimarisi & Durum Makinesi

## Sahne Akışı
`Title` → `Playing` → `Paused` → `GameOver` (tek tuşla `Playing`)

## Teknik Standartlar
- **Fixed Timestep:** Fizik/mantık 60 Hz sabit adım (`dt <= 0.05s` clamped), render `requestAnimationFrame` ile ayrıştırılmış.
- **Test Kancası:** `window.__GAME_DEBUG__ = { state, score, lives, fps, playerPos, entities }` zorunlu.
- **Mobil Desteği:** `390x844` ekranda sıfır yatay taşma + dokunmatik kontrol / D-pad.
