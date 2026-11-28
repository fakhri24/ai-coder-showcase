import fs from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("AI Coder Showcase — E2E & A11y", () => {
  test("galeri, detail karya, zero-cache, tema gelap/terang, mobile, dan axe-core bersih", async ({
    page,
  }) => {
    /** @type {string[]} */
    const consoleErrors = [];
    /** @type {string[]} */
    const pageErrors = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => {
      pageErrors.push(err.message);
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.waitForSelector('a[href="#/work/blok-blast"]', { timeout: 15000 });

    const meta = await page.evaluate(() => ({
      lang: document.documentElement.lang,
      cacheControl: document
        .querySelector('meta[http-equiv="Cache-Control"]')
        ?.getAttribute("content"),
      pragma: document.querySelector('meta[http-equiv="Pragma"]')?.getAttribute("content"),
      expires: document.querySelector('meta[http-equiv="Expires"]')?.getAttribute("content"),
    }));
    expect(meta).toEqual({
      lang: "id",
      cacheControl: "no-cache, no-store, must-revalidate",
      pragma: "no-cache",
      expires: "0",
    });

    const targetWorks = [
      { slug: "blok-blast", title: "Blok Blast" },
      { slug: "key-hunter", title: "KEY HUNTER" },
      { slug: "segar-juice-bar", title: "SEGAR! — Kedai Jus Pixel Art" },
      { slug: "mario-bross", title: "Mario 2D Adventure" },
      { slug: "blocky-run", title: "Temple Run 3D - Mini Runner" },
      { slug: "skyhop", title: "Skyhop — Parkour Langit 3D" },
      { slug: "crystal-parkour", title: "Crystal Parkour — Game Arcade 2D" },
    ];

    for (const work of targetWorks) {
      const card = page.locator(`a[href="#/work/${work.slug}"]`).first();
      await card.scrollIntoViewIfNeeded();
      await expect(card).toContainText(work.title);
      const loaded = await card
        .locator("img")
        .evaluate((img) => img instanceof HTMLImageElement && img.complete && img.naturalWidth > 0);
      expect(loaded, `Thumbnail gagal dimuat untuk ${work.slug}`).toBe(true);
    }

    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(300);

    const axeLight = await new AxeBuilder({ page }).analyze();
    expect(axeLight.violations).toEqual([]);
    fs.mkdirSync("test-results", { recursive: true });
    await page.screenshot({ path: "test-results/gallery-light.png" });

    // Uji Tema Gelap
    await page.locator('[data-action="toggle-theme"]').click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    const axeDark = await new AxeBuilder({ page }).analyze();
    expect(axeDark.violations).toEqual([]);
    await page.screenshot({ path: "test-results/gallery-dark.png" });

    // Kembali ke tema terang sebelum uji mobile & detail
    await page.locator('[data-action="toggle-theme"]').click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

    // Uji Mobile Galeri
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(200);
    const galleryOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(galleryOverflow).toBe(false);
    await page.screenshot({ path: "test-results/gallery-mobile.png" });

    // Uji Halaman Detail Karya Eksternal
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/#/work/blok-blast", { waitUntil: "domcontentloaded" });
    await expect(page.locator("h1:visible")).toHaveText("Blok Blast");
    await expect(page.locator('[data-ref="detail-authors"]')).toContainText("NUZULUL HAWA AULIA");
    await expect(page.locator('[data-ref="creator-btn"]')).toContainText("Ini Karyaku");
    await expect(page.locator('[data-ref="follower-btn"]')).toContainText("Ikuti Notif");
    await expect(page.locator('[data-ref="star-btn"]')).toBeVisible();

    const iframe = page.locator('[data-ref="work-iframe"]');
    await expect(iframe).toHaveAttribute("src", "https://hawaa4ai.github.io/blok-blast/");
    await page.locator('[data-action="reload-frame"]').click();
    const reloadedSrc = await iframe.getAttribute("src");
    expect(reloadedSrc).toMatch(/^https:\/\/hawaa4ai\.github\.io\/blok-blast\/\?v=\d+$/);
    await page.waitForTimeout(800);

    const axeDetail = await new AxeBuilder({ page }).exclude("iframe").analyze();
    expect(axeDetail.violations).toEqual([]);
    await page.screenshot({ path: "test-results/detail-desktop.png", fullPage: true });

    // Uji Mobile Detail
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(200);
    const detailOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(detailOverflow).toBe(false);
    await page.screenshot({ path: "test-results/detail-mobile.png", fullPage: true });

    // Uji pindah antar karya tidak membawa ?v= dan tetap 1 heading
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/#/work/key-hunter", { waitUntil: "domcontentloaded" });
    await expect(page.locator("h1:visible")).toHaveCount(1);
    await expect(page.locator("h1:visible")).toHaveText("KEY HUNTER");
    await expect(iframe).toHaveAttribute("src", "https://ghinqonitaaz-prog.github.io/key-hunter/");

    await page.goto("/#/work/segar-juice-bar", { waitUntil: "domcontentloaded" });
    await expect(page.locator("h1:visible")).toHaveCount(1);
    await expect(page.locator("h1:visible")).toHaveText("SEGAR! — Kedai Jus Pixel Art");
    await expect(iframe).toHaveAttribute(
      "src",
      "https://airaran-qterw-a-3.github.io/segar-juice-bar/",
    );

    // Uji karya embedded lokal
    await page.goto("/#/work/hello-world", { waitUntil: "domcontentloaded" });
    await expect(page.locator("h1:visible")).toHaveText("Hello World");
    await expect(iframe).toHaveAttribute("src", "./works/hello-world/");

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
