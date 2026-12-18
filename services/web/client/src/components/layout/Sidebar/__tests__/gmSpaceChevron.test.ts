import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const source = readFileSync(`${process.cwd()}/src/components/layout/Sidebar/SidebarEnvironment.tsx`, "utf8");
const trigger = source.slice(source.indexOf("<DropdownMenuTrigger asChild>"), source.indexOf("</DropdownMenuTrigger>"));

/** @see FR-sidebar-context-actions (GM space menu closing) */
describe("FR-sidebar-context-actions — GM space chevron", () => {
  it("nominal: the chevron turns when its own trigger is open", () => {
    expect(trigger).toMatch(/className=\{cn\([^)]*\)[^}]*"group /);
    expect(trigger).toContain("group-data-[state=open]:rotate-180");
  });

  it("edge: the trigger is the group (not an ancestor such as the sidebar)", () => {
    expect(trigger.indexOf('"group ')).toBeGreaterThan(-1);
    expect(trigger.indexOf('"group ')).toBeLessThan(trigger.indexOf("<ChevronDown"));
  });

  it("guard: no ancestor selector that the open mobile drawer would match", () => {
    expect(source).not.toContain("[[data-state=open]_&]");
  });
});
