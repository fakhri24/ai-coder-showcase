import { partitionGalleryWorks, resolveWorkThumbnailPath } from "../core/works.js";
import { cloneTemplateElement, qs, qsImage, qsTemplate } from "./dom.js";

/**
 * @typedef {import("../core/app-state.js").AppState} AppState
 * @typedef {import("../core/works.js").WorkViewModel} WorkViewModel
 */

let lastStructureSignature = "";
let lastStarsSignature = "";

/**
 * Membangun elemen kartu karya dari template HTML5.
 * @param {WorkViewModel} work
 * @param {HTMLTemplateElement} templateEl
 * @returns {HTMLElement}
 */
function buildWorkCard(work, templateEl) {
  const cardEl = cloneTemplateElement(templateEl);
  cardEl.dataset.slug = work.slug;
  if (cardEl instanceof HTMLAnchorElement) {
    cardEl.href = `#/work/${work.slug}`;
  }

  const thumbEl = qsImage(cardEl, '[data-ref="thumb"]');
  thumbEl.src = resolveWorkThumbnailPath(work);
  thumbEl.alt = work.title;

  qs(cardEl, '[data-ref="title"]').textContent = work.title;
  qs(cardEl, '[data-ref="desc"]').textContent = work.description;
  qs(cardEl, '[data-ref="stars"]').textContent = `⭐ ${work.starCount}`;
  qs(cardEl, '[data-ref="category"]').textContent = work.category;
  return cardEl;
}

/**
 * Memperbarui jumlah bintang pada kartu yang sudah ada tanpa membongkar ulang DOM.
 * @param {HTMLElement} galleryEl
 * @param {Record<string, number>} starCounts
 */
function updateCardStarsInPlace(galleryEl, starCounts) {
  for (const card of galleryEl.querySelectorAll('[data-ui="work-card"]')) {
    if (!(card instanceof HTMLElement)) continue;
    const slug = card.dataset.slug ?? "";
    qs(card, '[data-ref="stars"]').textContent = `⭐ ${starCounts[slug] ?? 0}`;
  }
}

/**
 * Merender halaman galeri utama (4 karya sorotan acak + karya terbaru ke terlama).
 * @param {AppState} state
 */
export function renderGallery(state) {
  const galleryEl = qs(document, '[data-ui="gallery-view"]');
  const isOpen = state.route.view === "gallery";
  galleryEl.dataset.state = isOpen ? "open" : "closed";
  if (!isOpen) return;

  const structureSig = `${state.works.length}:${state.featuredSlugs.join(",")}`;
  const starsSig = JSON.stringify(state.starCounts);

  if (structureSig === lastStructureSignature) {
    if (starsSig !== lastStarsSignature) {
      lastStarsSignature = starsSig;
      updateCardStarsInPlace(galleryEl, state.starCounts);
    }
    return;
  }

  lastStructureSignature = structureSig;
  lastStarsSignature = starsSig;

  const { featuredWorks, recentWorks } = partitionGalleryWorks(
    state.works,
    state.featuredSlugs,
    state.starCounts,
  );

  const tpl = qsTemplate(document, '[data-ref="tpl-work-card"]');
  const featuredSection = qs(galleryEl, '[data-ref="featured-section"]');
  const featuredGrid = qs(galleryEl, '[data-ref="featured-grid"]');
  const recentGrid = qs(galleryEl, '[data-ref="recent-grid"]');
  const recentCount = qs(galleryEl, '[data-ref="recent-count"]');

  featuredSection.hidden = featuredWorks.length === 0;
  featuredGrid.replaceChildren(...featuredWorks.map((work) => buildWorkCard(work, tpl)));
  recentCount.textContent = `${recentWorks.length} karya`;
  recentGrid.replaceChildren(...recentWorks.map((work) => buildWorkCard(work, tpl)));
}
