import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (file: string) => readFileSync(`${process.cwd()}/src/components/profile/${file}`, "utf8");
const PREFERENCE_FILES = [
  "ProfilePreferencesSection.tsx",
  "ProfileShowBothUnitsSwitch.tsx",
  "ProfileNewsletterSwitch.tsx",
  "ProfileFieldHelpSwitch.tsx",
];

/** @see FR-frontend-button-system (Two-state controls) */
describe("FR-frontend-button-system — Profile preferences use switches", () => {
  it("nominal: release notes, both units, newsletter and field help are switches", () => {
    for (const file of PREFERENCE_FILES) expect(read(file)).toContain("<Switch");
    expect(read("ProfilePreferencesSection.tsx")).toContain('id="mute-release-notes"');
  });

  it("edge: the preferences section mixes no checkbox with its switches", () => {
    for (const file of PREFERENCE_FILES) {
      expect(read(file)).not.toContain("<Checkbox");
      expect(read(file)).not.toContain("@/components/ui/checkbox");
    }
  });

  it("guard: each switch keeps an accessible label", () => {
    const section = read("ProfilePreferencesSection.tsx");
    expect(section).toContain('htmlFor="mute-release-notes"');
    expect(read("ProfileShowBothUnitsSwitch.tsx")).toContain('htmlFor="show-both-units"');
  });
});
