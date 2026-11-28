#!/usr/bin/env node
import { cpSync, existsSync } from "node:fs";
import path from "node:path";
import { rootDir } from "./works-registry.mjs";

const slug = process.argv[2];

if (!slug) {
  console.error("Pemakaian: pnpm new-work -- <slug-karya>");
  process.exit(1);
}

if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
  console.error(
    "Slug harus kebab-case: huruf kecil, angka, dan tanda hubung saja (contoh: snake-game).",
  );
  process.exit(1);
}

const targetDir = path.join(rootDir, "works", slug);
if (existsSync(targetDir)) {
  console.error(`works/${slug} sudah ada.`);
  process.exit(1);
}

const templateDir = path.join(rootDir, "works/_template/plain-html");
cpSync(templateDir, targetDir, { recursive: true });

console.log(`Karya baru dibuat di works/${slug}/`);
console.log("Selanjutnya:");
console.log(`  1. Bangun karyamu di works/${slug}/`);
console.log("  2. Tambahkan entry di data/works.json");
console.log("  3. Jalankan pnpm validate:works");
