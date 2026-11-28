import { buildWorkFrameSrc } from "../core/works.js";
import { qs, qsAnchor, qsIframe } from "./dom.js";

/**
 * @typedef {import("../core/app-state.js").AppState} AppState
 * @typedef {import("../core/types.js").WorkEntry} WorkEntry
 * @typedef {import("../core/types.js").WatcherRole} WatcherRole
 */

/**
 * Merender tombol klaim/ikuti notifikasi dan status pemantau pembuat karya.
 * @param {HTMLElement} detailEl
 * @param {AppState} state
 */
function renderWatchControls(detailEl, state) {
  /** @type {string[]} */
  const creatorNames = [];
  /** @type {WatcherRole | null} */
  let myRole = null;

  for (const watcher of state.watchers) {
    if (watcher.role === "creator") creatorNames.push(watcher.displayName);
    if (state.user && watcher.uid === state.user.uid) myRole = watcher.role;
  }

  qs(detailEl, '[data-ref="watching-note"]').hidden = creatorNames.length === 0;

  const creatorBtn = qs(detailEl, '[data-ref="creator-btn"]');
  const followerBtn = qs(detailEl, '[data-ref="follower-btn"]');

  const isCreator = myRole === "creator";
  const isFollower = myRole === "follower";

  creatorBtn.dataset.active = String(isCreator);
  creatorBtn.setAttribute("aria-pressed", String(isCreator));
  creatorBtn.textContent = isCreator ? "✓ Karyaku · Notif Aktif" : "🛠️ Ini Karyaku";
  creatorBtn.toggleAttribute("disabled", state.watchersUpdating);

  followerBtn.hidden = isCreator;
  followerBtn.dataset.active = String(isFollower);
  followerBtn.setAttribute("aria-pressed", String(isFollower));
  followerBtn.textContent = isFollower ? "🔔 Mengikuti" : "🔔 Ikuti Notif";
  followerBtn.toggleAttribute("disabled", state.watchersUpdating);
}

/**
 * Memperbarui sumber iframe dan bilah tautan eksternal hanya jika URL target berubah.
 * @param {HTMLElement} detailEl
 * @param {HTMLIFrameElement} iframeEl
 * @param {WorkEntry} work
 * @param {number} refreshNonce
 */
function renderWorkFrame(detailEl, iframeEl, work, refreshNonce) {
  const nextSrc = buildWorkFrameSrc(work, refreshNonce);
  iframeEl.title = work.title;
  if (iframeEl.dataset.loadedSrc !== nextSrc) {
    iframeEl.dataset.loadedSrc = nextSrc;
    iframeEl.src = nextSrc;
  }

  const externalBar = qs(detailEl, '[data-ref="external-actions"]');
  const externalLink = qsAnchor(detailEl, '[data-ref="external-link"]');
  const isExternal = work.hostingMode === "external" && Boolean(work.externalUrl);
  externalBar.hidden = !isExternal;
  if (isExternal && work.externalUrl) {
    externalLink.href = work.externalUrl;
  }
}

/**
 * Merender halaman detail karya beserta iframe pratinjau tanpa memuat ulang saat state lain berubah.
 * @param {AppState} state
 */
export function renderWorkDetail(state) {
  const detailEl = qs(document, '[data-ui="detail-view"]');
  const notFoundEl = qs(document, '[data-ui="notfound-view"]');
  const iframeEl = qsIframe(detailEl, '[data-ref="work-iframe"]');

  if (state.route.view !== "detail") {
    detailEl.dataset.state = "closed";
    notFoundEl.dataset.state = "closed";
    if (iframeEl.dataset.loadedSrc) {
      iframeEl.dataset.loadedSrc = "";
      iframeEl.src = "about:blank";
    }
    return;
  }

  const slug = state.route.slug;
  const work = state.works.find((item) => item.slug === slug) ?? null;

  if (!work) {
    detailEl.dataset.state = "closed";
    notFoundEl.dataset.state = state.works.length > 0 ? "open" : "closed";
    return;
  }

  notFoundEl.dataset.state = "closed";
  detailEl.dataset.state = "open";

  qs(detailEl, '[data-ref="detail-title"]').textContent = work.title;
  qs(detailEl, '[data-ref="detail-authors"]').textContent = `oleh ${work.authorNames.join(", ")}`;
  renderWatchControls(detailEl, state);

  const starBtn = qs(detailEl, '[data-ref="star-btn"]');
  starBtn.dataset.active = String(state.isStarred);
  starBtn.setAttribute("aria-pressed", String(state.isStarred));
  qs(detailEl, '[data-ref="star-icon"]').textContent = state.isStarred ? "⭐" : "☆";
  qs(detailEl, '[data-ref="star-count"]').textContent = String(state.starCounts[work.slug] ?? 0);

  renderWorkFrame(detailEl, iframeEl, work, state.refreshNonce);
}
