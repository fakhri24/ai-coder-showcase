/**
 * Mengambil elemen HTMLElement dari root tertentu secara aman.
 * @param {ParentNode} root
 * @param {string} selector
 * @returns {HTMLElement}
 */
export function qs(root, selector) {
  const found = root.querySelector(selector);
  if (!(found instanceof HTMLElement)) {
    throw new Error(`Elemen wajib tidak ditemukan: ${selector}`);
  }
  return found;
}

/**
 * Mengambil elemen anchor dari root tertentu.
 * @param {ParentNode} root
 * @param {string} selector
 * @returns {HTMLAnchorElement}
 */
export function qsAnchor(root, selector) {
  const found = root.querySelector(selector);
  if (!(found instanceof HTMLAnchorElement)) {
    throw new Error(`Elemen tautan tidak ditemukan: ${selector}`);
  }
  return found;
}

/**
 * Mengambil elemen image dari root tertentu.
 * @param {ParentNode} root
 * @param {string} selector
 * @returns {HTMLImageElement}
 */
export function qsImage(root, selector) {
  const found = root.querySelector(selector);
  if (!(found instanceof HTMLImageElement)) {
    throw new Error(`Elemen gambar tidak ditemukan: ${selector}`);
  }
  return found;
}

/**
 * Mengambil elemen iframe dari root tertentu.
 * @param {ParentNode} root
 * @param {string} selector
 * @returns {HTMLIFrameElement}
 */
export function qsIframe(root, selector) {
  const found = root.querySelector(selector);
  if (!(found instanceof HTMLIFrameElement)) {
    throw new Error(`Elemen iframe tidak ditemukan: ${selector}`);
  }
  return found;
}

/**
 * Mengambil elemen textarea dari root tertentu.
 * @param {ParentNode} root
 * @param {string} selector
 * @returns {HTMLTextAreaElement}
 */
export function qsTextarea(root, selector) {
  const found = root.querySelector(selector);
  if (!(found instanceof HTMLTextAreaElement)) {
    throw new Error(`Elemen textarea tidak ditemukan: ${selector}`);
  }
  return found;
}

/**
 * Mengambil elemen form dari root tertentu.
 * @param {ParentNode} root
 * @param {string} selector
 * @returns {HTMLFormElement}
 */
export function qsForm(root, selector) {
  const found = root.querySelector(selector);
  if (!(found instanceof HTMLFormElement)) {
    throw new Error(`Elemen form tidak ditemukan: ${selector}`);
  }
  return found;
}

/**
 * Mengambil elemen template HTML dari root tertentu.
 * @param {ParentNode} root
 * @param {string} selector
 * @returns {HTMLTemplateElement}
 */
export function qsTemplate(root, selector) {
  const found = root.querySelector(selector);
  if (!(found instanceof HTMLTemplateElement)) {
    throw new Error(`Elemen template tidak ditemukan: ${selector}`);
  }
  return found;
}

/**
 * Menduplikasi node akar dari template tanpa memakai innerHTML.
 * @param {HTMLTemplateElement} templateEl
 * @returns {HTMLElement}
 */
export function cloneTemplateElement(templateEl) {
  const fragment = templateEl.content.cloneNode(true);
  if (
    !(fragment instanceof DocumentFragment) ||
    !(fragment.firstElementChild instanceof HTMLElement)
  ) {
    throw new Error("Isi template harus memiliki satu elemen akar yang valid.");
  }
  return fragment.firstElementChild;
}

/**
 * Memasang avatar gambar atau huruf inisial cadangan tanpa placeholder kosong.
 * @param {HTMLElement} root
 * @param {string | null} photoUrl
 * @param {string} displayName
 */
export function applyAvatar(root, photoUrl, displayName) {
  const imgEl = qsImage(root, '[data-ref="avatar"]');
  const fallbackEl = qs(root, '[data-ref="avatar-fallback"]');
  if (photoUrl) {
    imgEl.src = photoUrl;
    imgEl.hidden = false;
    fallbackEl.hidden = true;
    return;
  }
  imgEl.hidden = true;
  imgEl.removeAttribute("src");
  fallbackEl.hidden = false;
  fallbackEl.textContent = (displayName.trim().charAt(0) || "?").toUpperCase();
}
