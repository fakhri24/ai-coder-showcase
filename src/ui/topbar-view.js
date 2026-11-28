import { formatShortDateId } from "../core/comments.js";
import { applyAvatar, cloneTemplateElement, qs, qsTemplate } from "./dom.js";

/**
 * @typedef {import("../core/app-state.js").AppState} AppState
 * @typedef {import("../core/validate.js").NotificationItem} NotificationItem
 */

/** @type {Record<NotificationItem["category"], string>} */
const NOTIF_CATEGORY_LABELS = {
  bug: "🐛 Bug",
  suggestion: "💡 Saran",
  praise: "⭐ Apresiasi",
  reply: "💬 Balasan",
};

let lastNotifKey = "";

/** @param {NotificationItem} item @returns {string} */
function getActionSummary(item) {
  if (item.type === "resolved") return "menandai masukanmu selesai di";
  if (item.type === "reply") return "membalas diskusi di";
  return "mengomentari";
}

/** @param {NotificationItem} item @param {HTMLTemplateElement} tpl @returns {HTMLElement} */
function buildNotifNode(item, tpl) {
  const rowEl = cloneTemplateElement(tpl);
  const btnEl = qs(rowEl, '[data-action="open-notif"]');
  btnEl.dataset.unread = String(!item.read);
  btnEl.dataset.notifId = item.id;
  btnEl.dataset.slug = item.workSlug;

  applyAvatar(rowEl, item.senderPhotoUrl, item.senderName);

  const tagEl = qs(rowEl, '[data-ref="tag"]');
  const isResolved = item.type === "resolved";
  tagEl.dataset.category = isResolved ? "resolved" : item.category;
  tagEl.textContent = isResolved ? "✅ Diperbaiki" : NOTIF_CATEGORY_LABELS[item.category];

  qs(rowEl, '[data-ref="date"]').textContent = formatShortDateId(item.createdAtMs);
  qs(rowEl, '[data-ref="summary"]').textContent =
    `${item.senderName} ${getActionSummary(item)} ${item.workTitle}`;
  qs(rowEl, '[data-ref="preview"]').textContent = item.previewText;
  qs(rowEl, '[data-ref="dot"]').hidden = item.read;
  return rowEl;
}

/**
 * Merender daftar notifikasi hanya saat isi berubah agar scroll tetap nyaman.
 * @param {HTMLElement} topbarEl
 * @param {readonly NotificationItem[]} items
 * @param {number} unreadCount
 */
function renderNotifList(topbarEl, items, unreadCount) {
  const signature = items.map((n) => `${n.id}:${n.read}`).join("|");
  if (signature === lastNotifKey) return;
  lastNotifKey = signature;

  const listEl = qs(topbarEl, '[data-ref="notif-list"]');
  const emptyEl = qs(topbarEl, '[data-ref="notif-empty"]');
  const markAllBtn = qs(topbarEl, '[data-ref="mark-all-read-btn"]');

  markAllBtn.hidden = unreadCount === 0;
  emptyEl.hidden = items.length > 0;

  if (items.length === 0) {
    listEl.replaceChildren();
    return;
  }

  const tpl = qsTemplate(document, '[data-ref="tpl-notif-item"]');
  listEl.replaceChildren(...items.map((item) => buildNotifNode(item, tpl)));
}

/**
 * Merender kontrol tema, status autentikasi, dan lonceng notifikasi di Topbar.
 * @param {AppState} state
 */
export function renderTopbar(state) {
  document.documentElement.dataset.theme = state.theme;
  const topbarEl = qs(document, '[data-ui="topbar"]');

  const themeBtn = qs(topbarEl, '[data-ref="theme-btn"]');
  themeBtn.textContent = state.theme === "dark" ? "☀️ Tema Terang" : "🌙 Tema Gelap";

  const guestEl = qs(topbarEl, '[data-ref="auth-guest"]');
  const userEl = qs(topbarEl, '[data-ref="auth-user"]');

  if (state.authLoading) {
    guestEl.dataset.state = "closed";
    userEl.dataset.state = "closed";
    return;
  }

  if (!state.user) {
    guestEl.dataset.state = "open";
    userEl.dataset.state = "closed";
    lastNotifKey = "";
    return;
  }

  guestEl.dataset.state = "closed";
  userEl.dataset.state = "open";

  qs(userEl, '[data-ref="user-name"]').textContent = state.user.displayName;
  const avatarImg = /** @type {HTMLImageElement} */ (qs(userEl, '[data-ref="user-avatar"]'));
  const avatarInitial = qs(userEl, '[data-ref="user-initial"]');
  if (state.user.photoUrl) {
    avatarImg.src = state.user.photoUrl;
    avatarImg.hidden = false;
    avatarInitial.hidden = true;
  } else {
    avatarImg.hidden = true;
    avatarInitial.hidden = false;
    avatarInitial.textContent = (state.user.displayName.charAt(0) || "U").toUpperCase();
  }

  const unreadCount = state.notifications.filter((n) => !n.read).length;
  const triggerEl = qs(topbarEl, '[data-ref="notif-trigger"]');
  const badgeEl = qs(topbarEl, '[data-ref="notif-badge"]');
  const panelEl = qs(topbarEl, '[data-ref="notif-panel"]');

  triggerEl.setAttribute("aria-expanded", String(state.notifPanelOpen));
  triggerEl.setAttribute(
    "aria-label",
    unreadCount > 0 ? `Notifikasi, ${unreadCount} belum dibaca` : "Notifikasi",
  );
  badgeEl.hidden = unreadCount === 0;
  badgeEl.textContent = unreadCount > 9 ? "9+" : String(unreadCount);
  panelEl.dataset.state = state.notifPanelOpen ? "open" : "closed";

  renderNotifList(topbarEl, state.notifications, unreadCount);
}
