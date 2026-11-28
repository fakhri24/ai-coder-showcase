import { describe, expect, it } from "vitest";
import {
  collectNotificationRecipients,
  filterTopLevelComments,
  formatShortDateId,
  groupAndCountComments,
  truncatePreview,
} from "../../src/core/comments.js";
import { createStore } from "../../src/core/store.js";
import {
  extractTimestampMs,
  sanitizeComment,
  sanitizeHttpUrl,
  sanitizeNotification,
  sanitizeWatcher,
  sanitizeWorksRegistry,
} from "../../src/core/validate.js";
import {
  buildWorkFrameSrc,
  parseHashRoute,
  partitionGalleryWorks,
  pickRandomSlugs,
  resolveWorkThumbnailPath,
} from "../../src/core/works.js";

describe("createStore", () => {
  it("mengisolasi salinan state dan menyebarkan perubahan ke pendengar", () => {
    const store = createStore({ count: 1, items: ["a"] });
    const received = [];
    const controller = new AbortController();

    store.subscribe((state) => received.push(state.count), { signal: controller.signal });
    store.setState((prev) => ({ ...prev, count: prev.count + 2 }));

    const snap = store.getState();
    snap.items.push("mutated");

    expect(store.getState().count).toBe(3);
    expect(store.getState().items).toEqual(["a"]);
    expect(received).toEqual([3]);

    controller.abort();
    store.setState((prev) => ({ ...prev, count: 10 }));
    expect(received).toEqual([3]);
  });
});

describe("validate sanitizers", () => {
  it("menolak data registri rusak dan memvalidasi URL HTTP/HTTPS", () => {
    expect(sanitizeHttpUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizeHttpUrl("https://example.com/a")).toBe("https://example.com/a");

    const parsed = sanitizeWorksRegistry([
      null,
      { slug: "INVALID SLUG", title: "Bad" },
      { slug: "ext-missing", title: "Ext", hostingMode: "external", externalUrl: null },
      {
        slug: "blok-blast",
        title: "Blok Blast",
        description: "Puzzle balok",
        authorNames: ["Hawa"],
        category: "game",
        thumbnailFile: "thumbnail.svg",
        hostingMode: "external",
        externalUrl: "https://hawaa4ai.github.io/blok-blast/",
      },
    ]);

    expect(parsed).toHaveLength(1);
    expect(parsed[0].slug).toBe("blok-blast");
  });

  it("mendukung dokumen komentar lama tanpa category/resolved", () => {
    const legacy = sanitizeComment("c1", {
      authorUid: "u1",
      authorName: "Sari",
      authorPhotoUrl: null,
      text: "Bagus sekali!",
      createdAt: { seconds: 1700000000, nanoseconds: 0 },
    });

    expect(legacy).not.toBeNull();
    expect(legacy?.category).toBe("praise");
    expect(legacy?.parentId).toBeNull();
    expect(legacy?.resolved).toBe(false);
    expect(legacy?.createdAtMs).toBe(1700000000000);
    expect(extractTimestampMs(null)).toBeNull();
  });

  it("menormalisasi watcher dan notification", () => {
    const w = sanitizeWatcher("u1", { role: "creator", displayName: "Aira" }, "segar");
    expect(w?.workSlug).toBe("segar");
    expect(w?.role).toBe("creator");

    const n = sanitizeNotification(
      "n1",
      {
        senderUid: "u2",
        senderName: "Ghina",
        workSlug: "segar",
        workTitle: "SEGAR!",
        commentId: "c9",
        type: "comment",
        category: "bug",
        previewText: "Tombol geser terpotong di HP",
        read: false,
      },
      "u1",
    );
    expect(n?.recipientUid).toBe("u1");
    expect(n?.category).toBe("bug");
  });
});

describe("works pure logic", () => {
  it("mengurai rute hash dengan benar", () => {
    expect(parseHashRoute("")).toEqual({ view: "gallery", slug: null });
    expect(parseHashRoute("#/")).toEqual({ view: "gallery", slug: null });
    expect(parseHashRoute("#/work/blok-blast")).toEqual({ view: "detail", slug: "blok-blast" });
    expect(parseHashRoute("#/work/blok-blast/")).toEqual({ view: "detail", slug: "blok-blast" });
    expect(parseHashRoute("#/work/bad slug!")).toEqual({ view: "gallery", slug: null });
  });

  it("memilih karya acak dan mengurutkan sisa karya terbaru ke terlama", () => {
    const works = sanitizeWorksRegistry([
      { slug: "a", title: "A", category: "game", hostingMode: "embedded", externalUrl: null },
      { slug: "b", title: "B", category: "tool", hostingMode: "embedded", externalUrl: null },
      { slug: "c", title: "C", category: "game", hostingMode: "embedded", externalUrl: null },
      { slug: "d", title: "D", category: "other", hostingMode: "embedded", externalUrl: null },
    ]);
    const picked = pickRandomSlugs(
      works.map((w) => w.slug),
      2,
      () => 0,
    );
    expect(picked).toHaveLength(2);

    const { featuredWorks, recentWorks } = partitionGalleryWorks(works, ["b"], { b: 4, d: 2 });
    expect(featuredWorks.map((w) => `${w.slug}:${w.starCount}`)).toEqual(["b:4"]);
    expect(recentWorks.map((w) => w.slug)).toEqual(["d", "c", "a"]);
    expect(resolveWorkThumbnailPath(works[0])).toBe("./works/a/thumbnail.svg");
  });

  it("menyusun URL iframe untuk embedded dan external dengan refreshNonce", () => {
    const [ext, emb] = sanitizeWorksRegistry([
      {
        slug: "ext",
        title: "Ext",
        hostingMode: "external",
        externalUrl: "https://example.com/game/",
      },
      { slug: "emb", title: "Emb", hostingMode: "embedded", externalUrl: null },
    ]);

    expect(buildWorkFrameSrc(ext, 0)).toBe("https://example.com/game/");
    expect(buildWorkFrameSrc(ext, 123)).toBe("https://example.com/game/?v=123");
    expect(buildWorkFrameSrc(emb, 123)).toBe("./works/emb/");
  });
});

describe("comments and notifications helpers", () => {
  it("mengelompokkan balasan kronologis dan menghitung statistik bug/saran", () => {
    const comments = [
      sanitizeComment("c2", {
        authorUid: "u2",
        authorName: "Budi",
        text: "Saran dark mode",
        category: "suggestion",
        resolved: true,
        createdAt: 2000,
      }),
      sanitizeComment("c1", {
        authorUid: "u1",
        authorName: "Ani",
        text: "Bug skor macet",
        category: "bug",
        resolved: false,
        createdAt: 1000,
      }),
      sanitizeComment("r2", {
        authorUid: "u1",
        authorName: "Ani",
        text: "Terima kasih!",
        category: "reply",
        parentId: "c1",
        createdAt: 4000,
      }),
      sanitizeComment("r1", {
        authorUid: "u3",
        authorName: "Pembuat",
        text: "Sudah dicek",
        category: "reply",
        parentId: "c1",
        createdAt: 3000,
      }),
    ].filter((item) => item !== null);

    const grouped = groupAndCountComments(comments);
    expect(grouped.counts).toEqual({ all: 2, bug: 1, suggestion: 1, praise: 0 });
    expect(grouped.issueStats).toEqual({ total: 2, resolved: 1 });
    expect(grouped.repliesByParent.c1.map((r) => r.id)).toEqual(["r1", "r2"]);
    expect(filterTopLevelComments(grouped.topLevel, "bug")).toHaveLength(1);
    expect(collectNotificationRecipients(["u1", "u2", "u1"], ["u3", "u2"], "u2")).toEqual([
      "u1",
      "u3",
    ]);
    expect(truncatePreview("   ", 20)).toBe("-");
    expect(truncatePreview("a".repeat(250), 180)).toHaveLength(180);
    expect(formatShortDateId(null)).toBe("Baru saja");
  });
});
