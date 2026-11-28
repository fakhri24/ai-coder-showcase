# Menambah Karya Baru

Ada dua mode hosting untuk sebuah karya — pilih sesuai situasi:

- **`embedded`** — source code karya ikut masuk ke repo ini (`works/<slug>/`) dan ikut ter-build jadi bagian dari situs yang sama (`./works/<slug>/`). Cocok untuk karya baru atau siswa yang belum punya deploy sendiri.
- **`external`** — karya sudah di-deploy sendiri oleh siswa (misalnya GitHub Pages repo mereka sendiri). Cukup simpan thumbnail + URL live-nya, tidak perlu source code masuk ke repo ini.

## Mode `embedded`

1. Scaffold folder karya baru dari template Vanilla HTML:
   ```bash
   pnpm new-work -- <slug-karya>
   ```
   Contoh: `pnpm new-work -- snake-game` (pakai kebab-case, huruf kecil, tanpa spasi).

2. Bangun karyamu di `works/<slug-karya>/` dengan HTML/CSS/JS statis (gunakan path relatif `./...`).
3. Simpan thumbnail sebagai `thumbnail.svg` (atau `.png`/`.jpg`) di root folder karya.
4. Tambahkan entry di `data/works.json` dengan `"hostingMode": "embedded"` dan `"externalUrl": null`.

## Mode `external`

1. Buat folder `works/<slug-karya>/` yang isinya **cuma thumbnail** (`thumbnail.svg`/`.png`/`.jpg`) — tidak perlu source code, karena karyanya sudah live di tempat lain.
2. Tambahkan entry di `data/works.json` dengan `"hostingMode": "external"` dan `"externalUrl"` diisi URL live karyanya (mis. `https://username-siswa.github.io/nama-repo/`).
3. Halaman detail karya menampilkan karya via iframe ke URL itu, dilengkapi tombol **"↻ Muat ulang versi terbaru"** dan **"Buka di tab baru ↗"**.

## Daftarkan di `data/works.json` (kedua mode)

```json
{
  "slug": "<slug-karya>",
  "title": "Judul Karya",
  "description": "Deskripsi singkat.",
  "authorNames": ["Nama Siswa"],
  "category": "game",
  "thumbnailFile": "thumbnail.svg",
  "hostingMode": "external",
  "externalUrl": "https://username-siswa.github.io/nama-repo/"
}
```

Lalu:
1. Jalankan `pnpm validate:works` dan `pnpm verify` untuk memastikan seluruh gerbang verifikasi lulus.
2. Commit & push ke `main` → GitHub Actions otomatis build & deploy ke GitHub Pages.
3. Dokumen `works/<slug-karya>` di Firestore akan otomatis dibuat saat bintang pertama diberikan oleh pengunjung.
