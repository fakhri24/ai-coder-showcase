/**
 * @typedef {import("./types.js").WorkEntry} WorkEntry
 * @typedef {WorkEntry & { starCount: number }} WorkViewModel
 * @typedef {{ view: "gallery", slug: null } | { view: "detail", slug: string }} RouteState
 */

/**
 * Mengurai string hash URL menjadi rute halaman galeri atau detail karya.
 * @param {string} rawHash
 * @returns {RouteState}
 */
export function parseHashRoute(rawHash) {
  const cleaned = rawHash.replace(/^#/, "").trim();
  const match = /^\/work\/([a-z0-9-]+)\/?$/.exec(cleaned);
  if (!match) {
    return { view: "gallery", slug: null };
  }
  return { view: "detail", slug: match[1] };
}

/**
 * Memilih sejumlah slug karya secara acak memakai pengacakan Fisher-Yates.
 * @param {readonly string[]} slugs
 * @param {number} count
 * @param {() => number} [randomFn]
 * @returns {string[]}
 */
export function pickRandomSlugs(slugs, count, randomFn = Math.random) {
  if (slugs.length === 0 || count <= 0) return [];
  const pool = structuredClone([...slugs]);
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(randomFn() * (i + 1));
    const current = pool[i];
    pool[i] = pool[j];
    pool[j] = current;
  }
  return pool.slice(0, count);
}

/**
 * Memisahkan daftar karya menjadi sorotan acak dan daftar terbaru ke terlama beserta jumlah bintang.
 * @param {readonly WorkEntry[]} works
 * @param {readonly string[]} randomSlugs
 * @param {Record<string, number>} starCounts
 * @returns {{ featuredWorks: WorkViewModel[], recentWorks: WorkViewModel[] }}
 */
export function partitionGalleryWorks(works, randomSlugs, starCounts) {
  /** @type {Map<string, WorkViewModel>} */
  const bySlug = new Map();
  /** @type {WorkViewModel[]} */
  const enriched = [];

  for (const work of works) {
    const item = {
      ...structuredClone(work),
      starCount: starCounts[work.slug] ?? 0,
    };
    bySlug.set(work.slug, item);
    enriched.push(item);
  }

  /** @type {Set<string>} */
  const featuredSet = new Set();
  /** @type {WorkViewModel[]} */
  const featuredWorks = [];

  for (const slug of randomSlugs) {
    const found = bySlug.get(slug);
    if (found && !featuredSet.has(slug)) {
      featuredSet.add(slug);
      featuredWorks.push(found);
    }
  }

  const recentWorks = [...enriched].reverse().filter((work) => !featuredSet.has(work.slug));
  return { featuredWorks, recentWorks };
}

/**
 * Menghasilkan path relatif thumbnail karya agar aman di root maupun subpath GitHub Pages.
 * @param {WorkEntry} work
 * @returns {string}
 */
export function resolveWorkThumbnailPath(work) {
  return `./works/${work.slug}/${work.thumbnailFile}`;
}

/**
 * Menyusun URL sumber iframe untuk karya embedded maupun external beserta cache-busting opsional.
 * @param {WorkEntry} work
 * @param {number} refreshNonce
 * @returns {string}
 */
export function buildWorkFrameSrc(work, refreshNonce) {
  if (work.hostingMode === "external" && work.externalUrl) {
    if (refreshNonce <= 0) return work.externalUrl;
    const separator = work.externalUrl.includes("?") ? "&" : "?";
    return `${work.externalUrl}${separator}v=${refreshNonce}`;
  }
  return `./works/${work.slug}/`;
}
