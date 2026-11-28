#!/usr/bin/env node
import { existsSync } from "node:fs";
import path from "node:path";
import { readWorksRegistry, workDir } from "./works-registry.mjs";

function validateWorkEntry(work) {
  const dir = workDir(work.slug);
  if (!existsSync(dir)) {
    return `✗ works/${work.slug} — folder tidak ditemukan (terdaftar di data/works.json tapi foldernya hilang)`;
  }

  const thumbnailPath = path.join(dir, work.thumbnailFile);
  if (!existsSync(thumbnailPath)) {
    return `✗ works/${work.slug} — thumbnail "${work.thumbnailFile}" tidak ditemukan`;
  }

  if (work.hostingMode === "external" && !work.externalUrl) {
    return `✗ works/${work.slug} — hostingMode "external" tapi externalUrl kosong`;
  }

  if (work.hostingMode === "embedded" && work.externalUrl) {
    return `✗ works/${work.slug} — hostingMode "embedded" seharusnya externalUrl bernilai null`;
  }

  return null;
}

const works = readWorksRegistry();
let hasError = false;

for (const work of works) {
  const err = validateWorkEntry(work);
  if (err) {
    console.error(err);
    hasError = true;
  } else {
    console.log(`✓ works/${work.slug}`);
  }
}

if (hasError) {
  console.error("\nValidasi works registry gagal.");
  process.exit(1);
}

console.log("\nSemua entry data/works.json valid.");
