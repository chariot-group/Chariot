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

  it("shows the single confirmation component in both modes", () => {
    const story = read("ui/confirm-dialog.stories.tsx");
    expect(story).toContain('from "@/components/ui/confirm-dialog"');
    expect(story).not.toContain("Sidebar/shared/ConfirmDialog");
    expect(story).toContain("isLoading={deleting}");
  });

  it("never wires a sidebar action to nothing", () => {
    expect(read("ui/sidebar.stories.tsx")).not.toContain("onSelect: () => undefined");
  });

  it("builds form stories from the app components and states", () => {
    expect(read("ui/input.stories.tsx")).toContain("<NameLabelField");
    expect(read("ui/input.stories.tsx")).toContain("<CompanionsSearchField");
    expect(read("ui/field-help.stories.tsx")).toContain("<LabelWithHelp");
    expect(read("ui/radio.stories.tsx")).toContain("optionCardStateClass");
    expect(read("ui/number-input.stories.tsx")).toContain("displayDistanceFt");
  });

  it("links every invalid field to its error message", () => {
    for (const name of ["input", "textarea", "select", "number-input", "dice-input"]) {
      const story = read(`ui/${name}.stories.tsx`);
      expect(story, name).toContain("<FieldError");
      expect(story, name).toContain("aria-describedby");
    }
  });

  it("does not teach a hint component the app never uses", () => {
    expect(read("ui/field.stories.tsx")).not.toContain("FieldDescription");
  });

  it("builds menus, drawer and placeholders from the app components", () => {
    expect(read("ui/context-menu.stories.tsx")).toContain("<SidebarItemWithActions");
    expect(read("ui/sheet.stories.tsx")).toContain("<MobileMenuNav");
    expect(read("ui/skeleton.stories.tsx")).toContain("<SkeletonBar");
    expect(read("ui/avatar.stories.tsx")).toContain("<MediaAvatar");
  });

 it("builds screen templates from the app screens", () => {
    expect(read("ui/form-dialog-template.stories.tsx")).toContain("<NameLabelField");
    expect(read("ui/toast-template.stories.tsx")).toContain("showToast(");
    expect(read("ui/empty-state-template.stories.tsx")).toContain("<ListCard");
    expect(read("ui/page-loading-template.stories.tsx")).toContain("<CharacterSheetSkeleton");
  });

  it("locks the template dialog while saving and keeps a rejected name in it", () => {
    const story = read("ui/form-dialog-template.stories.tsx");
    expect(story).toContain("if (saving) return;");
    expect(story).toContain("setServerError(true);\n        return;");
  });

  it("shows tokens by name, never a copied value, and the phone layouts", () => {
    expect(read("ui/colors-foundation.stories.tsx")).not.toMatch(/#[0-9a-fA-F]{3,8}\b|oklch|rgb\(/);
    for (const name of ["sidebar", "context-menu", "dialog", "form-dialog-template"]) {
      expect(read(`ui/${name}.stories.tsx`), name).toContain('viewport: { value: "mobile1"');
    }
  });

  it("keeps a way out in every dialog and blocks it only while saving", () => {
    const story = read("ui/dialog.stories.tsx");
    expect(story.match(/<DialogContent/g)!.length).toBeLessThanOrEqual(story.match(/t\("cancel"\)/g)!.length);
    expect(story).toContain("onOpenChange={(next) => !saving && setOpen(next)}");
  });
});
