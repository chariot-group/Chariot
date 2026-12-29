import { readFileSync } from "node:fs";
import { join } from "node:path";
import { NextIntlClientProvider } from "next-intl";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import en from "@/../messages/en.json";
import es from "@/../messages/es.json";
import fr from "@/../messages/fr.json";
import { InfoTooltip } from "@/components/ui/info-tooltip";

const render = (locale: "fr" | "en", moreInfoLabel?: string) =>
  renderToStaticMarkup(
    <NextIntlClientProvider
      locale={locale}
      messages={locale === "fr" ? fr : en}>
      <InfoTooltip
        content="content"
        moreInfoLabel={moreInfoLabel}>
        <span>trigger</span>
      </InfoTooltip>
    </NextIntlClientProvider>,
  );

describe("default labels of the overlay components", () => {
  it("follows the locale", () => {
    expect(render("fr")).toContain(`aria-label="${fr.ui.moreInfo.replace("'", "&#x27;")}"`);
    expect(render("en")).toContain(`aria-label="${en.ui.moreInfo}"`);
  });

  it("keeps the label given by the caller", () => {
    expect(render("fr", "Détails")).toContain('aria-label="Détails"');
  });

  it("defines the same ui keys in the three locales", () => {
    expect(Object.keys(en.ui).sort()).toEqual(Object.keys(fr.ui).sort());
    expect(Object.keys(es.ui).sort()).toEqual(Object.keys(fr.ui).sort());
  });

  it("gives the ui messages to the public site, which only receives a subset", () => {
    const layout = readFileSync(join(process.cwd(), "src/app/(public)/[locale]/layout.tsx"), "utf8");
    expect(layout).toContain("ui: messages.ui,");
  });
});
