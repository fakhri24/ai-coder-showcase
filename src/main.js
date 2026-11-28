import { createInitialState } from "./core/app-state.js";
import { createStore } from "./core/store.js";
import { sanitizeWorksRegistry } from "./core/validate.js";
import { parseHashRoute, pickRandomSlugs } from "./core/works.js";
import { subscribeAuth } from "./services/auth-service.js";
import { createSyncController } from "./services/sync-controller.js";
import { subscribeStarCounts } from "./services/works-service.js";
import { bindAppActions } from "./ui/app-actions.js";
import { renderComments } from "./ui/comments-view.js";
import { qs } from "./ui/dom.js";
import { attachErrorBoundary } from "./ui/error-boundary.js";
import { renderGallery } from "./ui/gallery-view.js";
import { renderTopbar } from "./ui/topbar-view.js";
import { renderWorkDetail } from "./ui/work-detail-view.js";

/** @typedef {import("./core/app-state.js").AppState} AppState */

const savedTheme = localStorage.getItem("showcase-theme") === "dark" ? "dark" : "light";
const store = createStore(createInitialState(savedTheme, parseHashRoute(location.hash)));
const rootController = new AbortController();
const sync = createSyncController(store);

/** @param {AppState} state */
function renderApp(state) {
  const banner = qs(document, '[data-ref="error-banner"]');
  banner.textContent = state.errorMessage;
  banner.dataset.state = state.errorMessage ? "error" : "closed";

  renderTopbar(state);
  renderGallery(state);
  renderWorkDetail(state);
  renderComments(state);
}

async function bootstrapRegistry() {
  const response = await fetch("./data/works.json", { cache: "no-store" });
  if (!response.ok) {
    throw new Error("Gagal memuat daftar karya dari data/works.json.");
  }
  const rawJson = /** @type {unknown} */ (await response.json());
  const works = sanitizeWorksRegistry(rawJson);
  const featuredSlugs = pickRandomSlugs(
    works.map((w) => w.slug),
    4,
  );
  store.setState((prev) => ({ ...prev, works, featuredSlugs }));
}

attachErrorBoundary(
  (message) => store.setState((prev) => ({ ...prev, errorMessage: message })),
  rootController.signal,
);
bindAppActions(store, rootController.signal);
store.subscribe(renderApp, { signal: rootController.signal });
renderApp(store.getState());

window.addEventListener(
  "hashchange",
  () => {
    store.setState((prev) => ({
      ...prev,
      route: parseHashRoute(location.hash),
      refreshNonce: 0,
      commentFilter: "all",
      commentText: "",
      notifPanelOpen: false,
    }));
    sync.syncDetailListeners();
  },
  { signal: rootController.signal },
);

subscribeStarCounts(
  (starCounts) => store.setState((prev) => ({ ...prev, starCounts })),
  (err) => console.error("Gagal memuat jumlah bintang:", err),
  rootController.signal,
);

let prevUid = "";
subscribeAuth((user) => {
  const nextUid = user?.uid ?? "";
  store.setState((prev) => ({ ...prev, user, authLoading: false }));
  if (nextUid !== prevUid) {
    prevUid = nextUid;
    sync.syncUserNotifications(user?.uid ?? null);
    sync.syncDetailListeners();
  }
}, rootController.signal);

sync.syncDetailListeners();
void bootstrapRegistry().catch((err) => {
  const msg = err instanceof Error ? err.message : "Gagal memuat katalog karya.";
  store.setState((prev) => ({ ...prev, errorMessage: msg }));
});
