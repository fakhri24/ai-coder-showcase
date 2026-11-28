import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(import.meta.dirname, "../..");

function collectFiles(dirPath, extList) {
  const results = [];
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(fullPath, extList));
    } else if (extList.some((ext) => entry.name.endsWith(ext))) {
      results.push(fullPath);
    }
  }
  return results;
}

function stripJsComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
}

function stripJsStringsAndComments(source) {
  return stripJsComments(source)
    .replace(/"(?:\\.|[^"\\])*"/g, '""')
    .replace(/'(?:\\.|[^'\\])*'/g, "''")
    .replace(/`(?:\\.|[^`\\])*`/g, "``");
}

function extractCssHeaders(cssText) {
  const cleaned = cssText.replace(/\/\*[\s\S]*?\*\//g, "");
  const headers = [];
  let buffer = "";
  for (const ch of cleaned) {
    if (ch === "{") {
      const candidate = buffer.trim();
      if (candidate) headers.push(candidate);
      buffer = "";
    } else if (ch === ";" || ch === "}") {
      buffer = "";
    } else {
      buffer += ch;
    }
  }
  return headers;
}

const coreFiles = collectFiles(path.join(ROOT, "src/core"), [".js"]);
const allSrcJsFiles = collectFiles(path.join(ROOT, "src"), [".js"]);
const allCssFiles = collectFiles(path.join(ROOT, "src/styles"), [".css"]);

describe("Penjaga Arsitektur & Preferensi Kode Personal", () => {
  it("src/core wajib 100% murni JS tanpa ketergantungan DOM/peramban", () => {
    const domGlobals = /\b(document|window|localStorage|HTMLElement|Element|location|alert)\b/;
    for (const filePath of coreFiles) {
      const code = stripJsComments(fs.readFileSync(filePath, "utf8"));
      expect(code, `Melanggar isolasi DOM pada ${path.relative(ROOT, filePath)}`).not.toMatch(
        domGlobals,
      );
    }
  });

  it("src/**/*.js dilarang memakai API raw HTML atau eval (anti-XSS)", () => {
    const forbidden = /\b(innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval)\b/;
    for (const filePath of allSrcJsFiles) {
      const code = stripJsComments(fs.readFileSync(filePath, "utf8"));
      expect(code, `Ditemukan API tidak aman pada ${path.relative(ROOT, filePath)}`).not.toMatch(
        forbidden,
      );
    }
  });

  it("src/**/*.js wajib patuh Kontrak 5-Data (dilarang classList/className atau selektor class)", () => {
    const forbiddenClassOps = /(\.classList\b|\.className\b|querySelector(?:All)?\(\s*["'`]\.)/;
    for (const filePath of allSrcJsFiles) {
      const code = stripJsComments(fs.readFileSync(filePath, "utf8"));
      expect(code, `Melanggar Kontrak 5-Data pada ${path.relative(ROOT, filePath)}`).not.toMatch(
        forbiddenClassOps,
      );
    }
  });

  it("CSS dilarang menargetkan selektor #id", () => {
    for (const filePath of allCssFiles) {
      const headers = extractCssHeaders(fs.readFileSync(filePath, "utf8"));
      for (const header of headers) {
        expect(
          header,
          `Ditemukan selektor #id terlarang di ${path.relative(ROOT, filePath)}: ${header}`,
        ).not.toMatch(/#[A-Za-z_-]/);
      }
    }
  });

  it("Setiap berkas JS di src/ maksimal 180 baris dan bebas ternary bersarang", () => {
    for (const filePath of allSrcJsFiles) {
      const raw = fs.readFileSync(filePath, "utf8");
      const lines = raw.split("\n").length;
      expect(
        lines,
        `Melebihi batas 180 baris pada ${path.relative(ROOT, filePath)}`,
      ).toBeLessThanOrEqual(180);

      const stripped = stripJsStringsAndComments(raw);
      const statements = stripped.split(/[;\n]/);
      for (const stmt of statements) {
        const ternaryMarks = stmt.match(/(?<!\?)\?(?![.?])/g) ?? [];
        expect(
          ternaryMarks.length,
          `Ternary bersarang terdeteksi di ${path.relative(ROOT, filePath)}: ${stmt}`,
        ).toBeLessThanOrEqual(1);
      }
    }
  });

  it("Standar KBM Matematika: hanya delimiter $ / $$ dan bebas panah berantai", () => {
    const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
    const filesToCheck = [{ name: "index.html", text: html }];
    for (const filePath of allSrcJsFiles) {
      filesToCheck.push({
        name: path.relative(ROOT, filePath),
        text: fs.readFileSync(filePath, "utf8"),
      });
    }

    for (const target of filesToCheck) {
      expect(target.text, `Delimiter LaTeX lawas pada ${target.name}`).not.toMatch(/\\\(|\\\[/);
      expect(target.text, `Panah berantai terlarang pada ${target.name}`).not.toMatch(
        /⇒|\\Rightarrow/,
      );
    }
  });
});
