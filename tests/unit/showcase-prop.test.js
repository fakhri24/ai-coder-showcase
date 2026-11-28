import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { collectNotificationRecipients, truncatePreview } from "../../src/core/comments.js";
import { sanitizeWorksRegistry } from "../../src/core/validate.js";
import { partitionGalleryWorks, pickRandomSlugs } from "../../src/core/works.js";

describe("Property-based invariants (fast-check)", () => {
  it("partitionGalleryWorks menjaga jumlah total karya tanpa duplikat slug", () => {
    fc.assert(
      fc.property(
        fc.uniqueArray(fc.stringMatching(/^[a-z0-9-]{1,12}$/), { minLength: 0, maxLength: 30 }),
        fc.integer({ min: 0, max: 6 }),
        (slugs, pickCount) => {
          const works = sanitizeWorksRegistry(
            slugs.map((slug) => ({
              slug,
              title: `Judul ${slug}`,
              category: "game",
              hostingMode: "embedded",
              externalUrl: null,
            })),
          );
          const randomSlugs = pickRandomSlugs(slugs, pickCount);
          const { featuredWorks, recentWorks } = partitionGalleryWorks(works, randomSlugs, {});

          const combinedSlugs = [
            ...featuredWorks.map((w) => w.slug),
            ...recentWorks.map((w) => w.slug),
          ];
          expect(combinedSlugs).toHaveLength(works.length);
          expect(new Set(combinedSlugs).size).toBe(works.length);
        },
      ),
      { numRuns: 100 },
    );
  });

  it("collectNotificationRecipients tidak pernah mengandung senderUid atau duplikat", () => {
    fc.assert(
      fc.property(
        fc.array(fc.string({ minLength: 0, maxLength: 16 })),
        fc.array(fc.string({ minLength: 0, maxLength: 16 })),
        fc.string({ minLength: 1, maxLength: 16 }),
        (watchers, extras, senderUid) => {
          const recipients = collectNotificationRecipients(watchers, extras, senderUid);
          expect(recipients).not.toContain(senderUid);
          expect(new Set(recipients).size).toBe(recipients.length);
          expect(recipients.every((uid) => uid.length > 0)).toBe(true);
        },
      ),
      { numRuns: 100 },
    );
  });

  it("truncatePreview selalu menghasilkan string 1..180 karakter dan sanitizeWorksRegistry anti-crash", () => {
    fc.assert(
      fc.property(fc.string(), fc.anything(), (rawText, arbitraryRegistry) => {
        const preview = truncatePreview(rawText, 180);
        expect(preview.length).toBeGreaterThanOrEqual(1);
        expect(preview.length).toBeLessThanOrEqual(180);

        const safeList = sanitizeWorksRegistry(arbitraryRegistry);
        expect(Array.isArray(safeList)).toBe(true);
      }),
      { numRuns: 100 },
    );
  });
});
