import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ConditionSelect } from "@/components/initiativeTracker/ConditionSelect";
import { createInitiativeTrackerRow, type InitiativeTrackerConditionEntry } from "@/store/slices/sessionSlice";

const link = { kind: "combatant" as const, sourceRowId: "g1:marion" };

const render = (conditions: InitiativeTrackerConditionEntry[]) =>
  renderToStaticMarkup(
    <ConditionSelect
      row={{
        ...createInitiativeTrackerRow({
          groupId: "g1", groupLabel: "G", characterId: "david", firstname: "David", lastname: "", surname: "",
          hitPoints: 5, maxHitPoints: 5, armorClass: 10, kind: "player",
        }),
        conditions,
      }}
      label="States"
      searchPlaceholder="Search"
      searchClearLabel="Clear"
      clearAllConditionsLabel="Clear all"
      emptyText="Empty"
      addBackLabel="Back"
      addConfirmLabel="Add"
      durationEnableLabel="Duration"
      durationAmountLabel="Amount"
      roundHintLabel="Hint"
      getConditionLabel={(condition) => condition}
      getConditionDescription={() => "help"}
      formatConditionEntryDuration={() => null}
      getConditionDurationUnits={() => []}
      onAddCondition={vi.fn()}
      onRemoveCondition={vi.fn()}
      onClearConditions={vi.fn()}
      stateLinks={{
        sources: [{ rowId: "g1:marion", name: "Marion", concentration: null }],
        sourceLabel: "Caused by", noSourceLabel: "None", confirmLabel: "Link",
        formatConcentrationLabel: (source, spell) => `${source} ${spell}`,
        formatLinkLabel: (state) => `link ${state}`,
        formatUnlinkLabel: (state) => `unlink ${state}`,
        onSetLink: vi.fn(),
      }}
    />,
  );

describe("FR-tracker-concentration — linked state badge", () => {
  it("nominal: a linked state shows the link icon", () => {
    expect(render([{ condition: "invisible", link }])).toContain("lucide-link-2");
  });

  it("guard: an unlinked state does not", () => {
    expect(render([{ condition: "invisible" }])).not.toContain("lucide-link-2");
  });
});
