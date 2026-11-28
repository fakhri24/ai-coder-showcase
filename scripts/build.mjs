import fs from "node:fs";
import path from "node:path";
import { readWorksRegistry, rootDir, workDir } from "./works-registry.mjs";

const distDir = path.join(rootDir, "dist");
const FIVE_MB = 5 * 1024 * 1024;

function summarizeDir(dirPath) {
  let fileCount = 0;
  let totalBytes = 0;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      const sub = summarizeDir(fullPath);
      fileCount += sub.fileCount;
      totalBytes += sub.totalBytes;
    } else {
      fileCount += 1;
      totalBytes += fs.statSync(fullPath).size;
    }
  }
  return { fileCount, totalBytes };
}

// Hapus dist lama agar tidak ada berkas sisa
fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

// Salin aplikasi Vanilla JS utama tanpa bundler
fs.copyFileSync(path.join(rootDir, "index.html"), path.join(distDir, "index.html"));
fs.cpSync(path.join(rootDir, "src"), path.join(distDir, "src"), { recursive: true });
fs.cpSync(path.join(rootDir, "data"), path.join(distDir, "data"), { recursive: true });

// Salin seluruh karya terdaftar ke dist/works/<slug>/
const works = readWorksRegistry();
const worksDistDir = path.join(distDir, "works");
fs.mkdirSync(worksDistDir, { recursive: true });

for (const work of works) {
  const sourceDir = workDir(work.slug);
  if (!fs.existsSync(sourceDir)) {
    throw new Error(
      `works/${work.slug} terdaftar di data/works.json tapi foldernya tidak ada — jalankan "pnpm validate:works"`,
    );
  }
  const targetDir = path.join(worksDistDir, work.slug);
  fs.cpSync(sourceDir, targetDir, {
    recursive: true,
    filter: (src) => !src.endsWith("README.md"),
  });
}

const { fileCount, totalBytes } = summarizeDir(distDir);
const sizeKb = (totalBytes / 1024).toFixed(2);
const cacheNote = totalBytes < FIVE_MB ? "memenuhi batas Zero-Cache < 5 MB" : "PERINGATAN > 5 MB";

console.log(`Build selesai: ${fileCount} berkas, ${sizeKb} KB (${cacheNote}).`);
