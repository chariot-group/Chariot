import { describe, expect, it } from "vitest";

import { embeddingSettings, toSettings } from "@/../.storybook/settings";

const embedded = (theme: string | undefined, lang: string) => ({
  parent: { document: { documentElement: { dataset: { theme }, lang } } },
});

describe("theme and locale of a story", () => {
  it("takes those of the docs page embedding it", () => {
    expect(embeddingSettings(embedded("light", "es"))).toEqual({ theme: "light", locale: "es" });
  });

  it("keeps the toolbar ones outside a docs frame", () => {
    const top: { parent?: unknown } = {};
    top.parent = top;
    expect(embeddingSettings(top as { parent: unknown })).toBeNull();
    expect(embeddingSettings(embedded(undefined, "en"))).toBeNull();
  });

  it("falls back without error on an unreadable parent or unknown values", () => {
    const crossOrigin = {
      parent: {
        get document(): never {
          throw new Error("cross-origin");
        },
      },
    };
    expect(embeddingSettings(crossOrigin)).toBeNull();
    expect(toSettings("sepia", undefined)).toEqual({ theme: "dark", locale: "fr" });
  });
});
