import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { buttonVariants } from "@/components/ui/button";

const read = (file: string) => readFileSync(resolve(process.cwd(), "src/components", file), "utf8");

describe("FR-frontend-design — buttons take their look from variants", () => {
  it.each([
    "initiativeTracker/InitiativeTrackerTurnControls.tsx",
    "initiativeTracker/ConcentrationSaveDialog.tsx",
    "initiativeTracker/ConcentrationStateBadge.tsx",
    "initiativeTracker/ConditionSelect.tsx",
    "dialogs/SessionWheelDepositBar.tsx",
    "media/MediaAvatarUpload.tsx",
    "character/MonsterCodexDialog.tsx",
    "character/tabContents/magic/CodexSpellSearchDialog.tsx",
  ])("nominal: %s uses the destructive variant, with no red styled by hand", (file) => {
    const source = read(file);
    expect(source).toMatch(/"destructive(-quiet)?"/);
    expect(source).not.toMatch(/hover:(bg|text)-(red|destructive)/);
  });

  it.each([
    "character/LongRestButton.tsx",
    "character/ShortRestButton.tsx",
    "character/tabContents/magic/SpellCastControls.tsx",
  ])("nominal: %s keeps no button height, radius or fill in a class variable", (file) => {
    const source = read(file);
    expect(source).toContain('"sm"');
    expect(source).not.toMatch(/buttonClass|compact(Btn|SingleButton|Blocked)|rounded(-[lr])?-\[15px\]/);
  });

  it("edge: the quiet destructive cross has no fill at rest and turns red on hover", () => {
    const classes = buttonVariants({ variant: "destructive-quiet" }).split(" ");
    expect(classes).toContain("hover:text-red");
    expect(classes.some((name) => name.startsWith("bg-"))).toBe(false);
  });

  it("edge: a wrapping button grows with its label instead of truncating it", () => {
    const classes = buttonVariants({ size: "multiline" });
    expect(classes).toContain("h-auto");
    expect(classes).toContain("whitespace-normal");
    expect(classes).not.toContain("whitespace-nowrap");
  });

  it("guard: the pill shape replaces the radius, the default shape keeps it", () => {
    expect(buttonVariants({ shape: "pill" })).toContain("rounded-full");
    expect(buttonVariants({ shape: "pill" })).not.toContain("rounded-[13px]");
    expect(buttonVariants({})).toContain("rounded-[13px]");
  });
});
