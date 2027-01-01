import { configureStore } from "@reduxjs/toolkit";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Provider } from "react-redux";
import { describe, expect, it, vi } from "vitest";
import messages from "@/../messages/en.json";

// Render dialog parts inline (no portal) so the static markup can be inspected.
vi.mock("@/components/ui/dialog", () => {
  const Part = ({ children }: { children?: ReactNode }) => <div>{children}</div>;
  return {
    Dialog: Part,
    DialogContent: Part,
    DialogHeader: Part,
    DialogFooter: Part,
    DialogTitle: Part,
    DialogDescription: Part,
  };
});

import { ConcentrationStatesDialog } from "@/components/initiativeTracker/ConcentrationStatesDialog";
import sessionReducer, {
  appendInitiativeTrackerRows,
  createInitiativeTrackerRow,
  startBattle,
  updateInitiativeTrackerRow,
} from "@/store/slices/sessionSlice";

const buildRow = (characterId: string, firstname: string) =>
  createInitiativeTrackerRow({
    groupId: "g1", groupLabel: "G", characterId, firstname, lastname: "", surname: "",
    hitPoints: 5, maxHitPoints: 5, armorClass: 10, kind: "player",
  });

const concentration = { id: "c1", spellName: "Bless", sinceRound: 1 };

const render = (concentrating: boolean, playerSessionCode?: string) => {
  const store = configureStore({ reducer: { session: sessionReducer } });
  const caster = buildRow("marion", "Marion");
  const masked = {
    ...buildRow("spy", "Vecna"),
    playerDisplayName: "Stranger",
    playerFieldVisibility: { ...caster.playerFieldVisibility, name: false },
  };
  store.dispatch(appendInitiativeTrackerRows([caster, buildRow("david", "David"), masked]));
  store.dispatch(startBattle());
  if (concentrating) {
    store.dispatch(
      updateInitiativeTrackerRow({
        id: caster.id,
        changes: { concentration },
      }),
    );
  }
  return renderToStaticMarkup(
    <Provider store={store}>
      <NextIntlClientProvider
        locale="en"
        messages={messages}>
        <ConcentrationStatesDialog
          casterRowId={caster.id}
          concentration={concentration}
          playerSessionCode={playerSessionCode}
          onClose={vi.fn()}
        />
      </NextIntlClientProvider>
    </Provider>,
  );
};

describe("FR-tracker-concentration — state asked after a concentration spell", () => {
  it("nominal: names the spell and lists every combatant, none preselected", () => {
    const html = render(true);
    expect(html).toContain("Add a condition with “Bless”?");
    expect(html).toContain("Marion");
    expect(html).toContain("David");
    expect(html).not.toContain('aria-checked="true"');
  });

  it("guard: cannot be confirmed without a state and a target", () => {
    expect(render(true)).toMatch(/<button[^>]*disabled=""[^>]*>(<span[^>]*>)?Add condition/);
  });

  it("edge: renders nothing once the concentration is over", () => {
    expect(render(false)).toBe("");
  });

  it("guard: a player never reads a name hidden by the GM", () => {
    expect(render(true)).toContain("Vecna");
    const html = render(true, "ABC123");
    expect(html).not.toContain("Vecna");
    expect(html).toContain("Stranger");
  });

  it("edge: a player whose concentration is hidden from players is still asked", () => {
    expect(render(false, "ABC123")).toContain("Bless");
  });
});
