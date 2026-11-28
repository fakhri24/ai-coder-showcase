
## 2026-11-07: Tata Letak Galeri (4 Karya Acak + Urutan Terbaru ke Terlama)
- **Konsep**: Tampilan beranda galeri dipecah menjadi dua bagian:
  1. **Baris Pertama (4 Karya Acak)**: 4 karya dipilih secara acak (Fisher-Yates) dan dimemoize berbasis set slug karya agar posisinya stabil saat data bintang (⭐) Firestore ter-update. Grid desktop diset tepat 4 kolom (`repeat(4, minmax(0, 1fr))`) dan responsif untuk tablet/mobile.
  2. **Bagian Bawah (Karya Terbaru ke Terlama)**: Sisa karya (seluruh karya dikurangi 4 karya acak) ditampilkan dari yang paling baru ditambahkan hingga yang paling awal menggunakan urutan reverse dari registri.
- **File Terdampak**: `apps/gallery/src/features/gallery/pages/GalleryPage.tsx` dan `GalleryPage.module.css`.


## 2026-11-28: Notifikasi Pembuat Karya (Cara A), Thread Komentar, Zero-Cache, & 3 Karya Baru
- **Fitur Notifikasi & Klaim Karya (`apps/gallery/src/features/notifications`)**:
  - Pembuat karya dapat mengklik **"🛠️ Ini Karyaku"** (atau pengulas mengklik **"🔔 Ikuti Notif"**) yang disimpan di `works/{slug}/watchers/{uid}`.
  - Setiap komentar baru, balasan, atau penandaan **✅ Sudah Diperbaiki** mengirim notifikasi real-time ke `users/{uid}/notifications/{notifId}` dengan lonceng notifikasi **🔔** + badge angka + nada Web Audio ringan di TopBar.
- **Upgrade Komentar (`apps/gallery/src/features/comments`)**:
  - Menambahkan kategori (`🐛 Bug`, `💡 Saran`, `⭐ Apresiasi`), balasan bertingkat (`Balas`), badge `Pembuat Karya`, tombol **`✅ Tandai Diperbaiki`**, serta chip filter kategori.
- **Perbaikan Star & Zero-Cache**:
  - `starsService.ts` otomatis membuat dokumen `works/{slug}` pada bintang pertama agar seluruh karya baru dapat menerima bintang tanpa error `NOT_FOUND`.
  - Meta tag Zero-Cache (`no-cache, no-store, must-revalidate`, `Pragma: no-cache`, `Expires: 0`) dipasang di `apps/gallery/index.html`, ditambah tombol **`↻ Muat ulang versi terbaru`** pada iframe karya eksternal di `WorkFrame.tsx`.
- **Registri Karya (`works.json`)**:
  - Memperbarui metadata `mario-bross` menjadi **Mario 2D Adventure**, menambahkan **Blok Blast**, **KEY HUNTER**, dan **SEGAR! — Kedai Jus Pixel Art**.
  - Link `https://pee-species-explore-tin.trycloudflare.com` tidak ditambahkan karena quick tunnel tersebut sudah tidak aktif (*Could not resolve host*).
- **Keamanan (`apps/gallery/firestore.rules`)**:
  - Diterapkan aturan validasi ketat untuk `works`, `stars`, `watchers`, `comments` (tetap kompatibel dengan klien lama), dan `notifications` (khusus pemilik UID).


## 2026-11-28 (v2): Migrasi Penuh ke Modern Vanilla JavaScript (`_templates/vanilla-verified-app`)
- **Arsitektur**: Aplikasi utama galeri dimigrasi dari React 19 + Vite + TypeScript ke Modern Vanilla JavaScript ESM murni tanpa bundler (`index.html`, `src/core/`, `src/services/`, `src/ui/`, `src/styles/`), mengacu pada `/Users/fakhri246/project/_templates/vanilla-verified-app/`.
- **Backup Sejarah React**: Kondisi sebelum migrasi diabadikan pada branch `archive/pre-vanilla` (commit `79ea5df`).
- **Perbaikan Rules `existsAfter`**: Mengganti `getAfter(...) != null` dan `== null` pada aturan `works/{workId}` di `firestore.rules` menjadi `existsAfter(...)` dan `!existsAfter(...)` agar transaksi unstar tidak gagal.
- **Standar Verifikasi**: Menggunakan `pnpm` dengan 7 lapis pemeriksaan (`validate:works`, `tsc --checkJs`, `Biome`, `tests/arch/`, `Vitest` + `fast-check`, `Playwright` + `@axe-core/playwright`, dan audit tangkapan layar Light/Dark/Mobile).
