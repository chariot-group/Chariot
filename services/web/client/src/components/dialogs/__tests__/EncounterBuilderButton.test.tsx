/** @see FR-group-npc-encounter-builder */

import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import messages from "@/../messages/fr.json";

const codexHealth = vi.hoisted(() => ({ isAvailable: true, isChecking: false }));
vi.mock("@/hooks/useCodexHealth", () => ({ useCodexHealth: () => codexHealth }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/fr" }));
vi.mock("@/services/CodexService", () => ({ default: {} }));
vi.mock("@/lib/codexBatchCharacterCreate", () => ({}));
vi.mock("@/store/hooks", () => ({ useAppDispatch: () => vi.fn(), useAppSelector: () => null }));

async function render() {
  const { EncounterBuilderButton } = await import("@/components/dialogs/EncounterBuilderButton");
  return renderToStaticMarkup(
    <NextIntlClientProvider
      locale="fr"
      messages={messages}>
      <EncounterBuilderButton
        onCreateGroup={vi.fn()}
        onRefreshGroups={vi.fn()}
      />
    </NextIntlClientProvider>,
  );
}

describe("FR-group-npc-encounter-builder — EncounterBuilderButton", () => {
  it("nominal: a secondary icon button named after the feature", async () => {
    codexHealth.isAvailable = true;
    const html = await render();

    expect(html).toContain('aria-label="Créateur de rencontres"');
    expect(html).not.toContain("aria-disabled");
    expect(html).toContain("lucide-scale");
    expect(html).not.toContain("lucide-wand");
    expect(html).not.toMatch(/codex/i);
  });

  it("edge: grayed with the reason when the community library is unavailable", async () => {
    codexHealth.isAvailable = false;
    const html = await render();

    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain("La librairie communautaire est actuellement indisponible");
    expect(html).toContain("opacity-50");
  });
});
