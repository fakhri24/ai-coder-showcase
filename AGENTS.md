# AGENTS.md — AI Coder Showcase (Vanilla Verified App)

Dokumen panduan arsitektur, kontrak preferensi kode, dan protokol verifikasi otomatis
untuk aplikasi galeri **AI Coder Showcase** berbasis **Modern Vanilla JavaScript (0 Runtime Dependencies)**.

---

## Arsitektur Inti (100% Terpisah Antara Logika, Layanan Firebase, & DOM)

1. **`src/core/` (Pure JavaScript — Bebas DOM)**:
   - Hanya berisi logika bisnis, state store (`EventTarget`), routing hash murni, dan validasi skema runtime (`validate.js`).
   - **Dilarang keras** mengakses `document`, `window`, `localStorage`, atau tipe DOM apa pun.
   - Seluruh tipe data wajib dikawal dengan JSDoc strict (`@typedef`, `@param`, `@returns`).
2. **`src/services/` (Integrasi Firebase Modular ESM v11.4.0)**:
   - Berisi integrasi Auth & Firestore dengan pembersihan otomatis via `AbortSignal`.
   - Seluruh dokumen jaringan wajib disanitasi lewat validator di `src/core/validate.js`.
3. **`src/ui/` & `index.html` (Lapisan DOM — Aliran Satu Arah)**:
   - Data mengalir satu arah: `state -> render`.
   - Menggunakan Web API modern: `<template>`, `replaceChildren()`, Popover API (`toast`), dan `AbortController`.
4. **Kontrak 5-Data (`data-*` Bridge)**:
   - `data-ui`: batas komponen untuk *scoped query*.
   - `data-action`: pemicu aksi terpusat (`click`, `submit`, `input`).
   - `data-ref`: penanda elemen target manipulasi teks/nilai.
   - `data-state`: sumber kebenaran status visual (dibaca CSS, diubah JS).
   - `data-[param]`: payload data pada elemen (mis. `data-slug`, `data-category`).

---

## Preferensi Gaya Kode Personal (Dikawal Otomatis oleh `tests/arch/`)

1. **JS Bebas Class Warisan**: Utamakan fungsi murni dan objek biasa.
2. **Kontrak 5-Data Ketat**:
   - JS dilarang menyentuh `.classList`, `.className`, atau menyeleksi via `.nama-class`.
   - CSS dilarang menargetkan `#id` pada posisi selektor.
3. **Anti-XSS Mutlak**: Dilarang memakai `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, atau `eval`.
4. **Ukuran & Keterbacaan**:
   - Setiap berkas di `src/` maksimal **180 baris**.
   - Dilarang memakai *ternary* bersarang.
   - Kompleksitas kognitif tiap fungsi maksimal `12` (Biome).
5. **Zero-Cache & Pipa Verifikasi 7 Lapis (`pnpm verify`)**:
   - Wajib lulus `pnpm validate:works`, `pnpm check:types`, `pnpm check:lint`, `pnpm test:arch`, `pnpm test:unit`, `pnpm test:e2e`, dan `pnpm build`.
