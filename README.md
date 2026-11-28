# AI Coder Showcase

Galeri karya (website/app/game) anggota ekskul **AI Coder**, dibangun dengan **Modern Vanilla JavaScript (ES Modules, 0 Runtime Dependencies, 0 Bundler)**. Siapa saja bisa mencoba karya tanpa login; user yang login dengan Google bisa memberi ⭐, menandai **🛠️ Ini Karyaku** / **🔔 Ikuti Notif**, memberi komentar (`🐛 Bug`, `💡 Saran`, `⭐ Apresiasi`), membalas, dan menandai laporan bug selesai.

## Struktur Repo

```text
index.html        Kerangka aplikasi & template HTML5 + Zero-Cache meta
data/works.json   Registri resmi seluruh karya siswa
src/core/         100% logika murni bebas DOM (store, validate, works, comments)
src/services/     Integrasi Firebase Modular ESM v11.4.0 + AbortSignal
src/ui/           Render satu arah + Kontrak 5-Data (data-*)
src/styles/       Design System Rosé Pine (Light/Dark) bertingkat @layer
works/<slug>/     Folder karya atau thumbnail tiap siswa
scripts/          Dev server zero-cache, build statis, & validator registri
tests/            Tes arsitektur, unit, property-based (fast-check), & Playwright + Axe
```

## Menjalankan & Verifikasi Secara Lokal

```bash
pnpm install
pnpm dev            # Jalankan server lokal Zero-Cache + live reload
pnpm verify         # Jalankan 7 lapis verifikasi (validate, tsc, biome, arch, unit, e2e)
pnpm build          # Bangun output statis ke dist/
```

## Menambah Karya Baru & Deploy

- Lihat panduan lengkap di [CONTRIBUTING.md](./CONTRIBUTING.md).
- Aturan Firestore ada di [firestore.rules](./firestore.rules) (`firebase deploy --only firestore:rules --project ai-coder-showcase`).
- Push ke branch `main` otomatis men-deploy folder `dist/` ke GitHub Pages via `.github/workflows/deploy.yml`.
