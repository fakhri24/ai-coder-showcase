import { cloneTemplateElement, qs, qsTemplate } from "./dom.js";

/** @typedef {"info" | "success" | "warning" | "error"} ToastTone */

/**
 * Menutup elemen toast tunggal dan menyembunyikan region popover bila sudah kosong.
 * @param {HTMLElement} toastEl
 * @param {HTMLElement} region
 */
function removeToastNode(toastEl, region) {
  toastEl.remove();
  if (region.childElementCount === 0 && typeof region.hidePopover === "function") {
    try {
      region.hidePopover();
    } catch {
      // Abaikan jika popover sudah tertutup otomatis oleh peramban.
    }
  }
}

/**
 * Menampilkan notifikasi toast kartu beraksen di kanan bawah via Popover API.
 * @param {string} title
 * @param {string} text
 * @param {ToastTone} [tone]
 */
export function showToast(title, text, tone = "info") {
  const region = qs(document, '[data-ref="toast-region"]');
  const templateEl = qsTemplate(document, '[data-ref="tpl-toast"]');
  const toastEl = cloneTemplateElement(templateEl);

  toastEl.dataset.tone = tone;
  qs(toastEl, '[data-ref="toast-title"]').textContent = title;
  qs(toastEl, '[data-ref="toast-text"]').textContent = text;

  // Batasi maksimal 3 toast serentak agar pojok kanan bawah tetap rapi.
  while (region.childElementCount >= 3 && region.firstElementChild) {
    region.firstElementChild.remove();
  }
  region.append(toastEl);

  if (typeof region.showPopover === "function") {
    try {
      region.showPopover();
    } catch {
      // Abaikan jika popover region sudah berstatus terbuka.
    }
  }

  window.setTimeout(() => {
    if (toastEl.isConnected) {
      removeToastNode(toastEl, region);
    }
  }, 3600);
}

/**
 * Menutup notifikasi toast terdekat saat tombol silang diklik pengguna.
 * @param {HTMLElement} triggerEl
 */
export function dismissToast(triggerEl) {
  const region = qs(document, '[data-ref="toast-region"]');
  const toastEl = triggerEl.closest('[data-ui="toast-item"]');
  if (toastEl instanceof HTMLElement) {
    removeToastNode(toastEl, region);
  }
}
