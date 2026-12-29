import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(join(process.cwd(), "src/components", path), "utf8");

describe("stories stay faithful to the app", () => {
  it("builds the side menu from the real sidebar parts and button roles", () => {
    const story = read("ui/sidebar.stories.tsx");
    expect(story).toContain("SidebarItemWithActions");
    expect(story).toContain("SidebarCharacterKindBadge");
    expect(story).toMatch(/<Button\s+variant="primary"\s+align="start"/);
    expect(story).toContain('tone={isGm ? "yellow" : "green"}');
  });

  it("shows both confirmation components while they coexist", () => {
    const story = read("ui/confirm-dialog.stories.tsx");
    expect(story).toContain('from "@/components/ui/confirm-dialog"');
    expect(story).toContain('from "@/components/layout/Sidebar/shared/ConfirmDialog"');
  });

  it("never wires a sidebar action to nothing", () => {
    expect(read("ui/sidebar.stories.tsx")).not.toContain("onSelect: () => undefined");
  });
});
