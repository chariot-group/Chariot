import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { segmentedTabsTriggerClassName } from "@/components/ui/tabs";

const root = resolve(process.cwd(), "src/components");
const read = (file: string) => readFileSync(resolve(root, file), "utf8");

describe("FR-frontend-design — segmented tabs, radios and field labels", () => {
  it.each(["dialogs/SessionCommunityLibraryDialog.tsx", "initiativeTracker/ConcentrationSpellDialog.tsx"])(
    "nominal: %s uses the shared segmented tabs, active in primary",
    (file) => {
      expect(read(file)).toContain("segmentedTabsTriggerClassName");
      expect(segmentedTabsTriggerClassName).toContain("data-[state=active]:bg-white");
      expect(segmentedTabsTriggerClassName).toContain("data-[state=active]:text-on-white");
    },
  );

  it("edge: the duplication radios use the shared radio style", () => {
    const dialog = read("dialogs/DuplicateCharacterDialog.tsx");
    expect(dialog.match(/cn\(RADIO_INPUT_CLASS, "mt-0\.5"\)/g)).toHaveLength(3);
    expect(dialog).not.toContain("accent-primary");
  });

  it("guard: no Label sets its own size or weight", () => {
    const offenders = readdirSync(root, { recursive: true, encoding: "utf8" })
      .filter((file) => file.endsWith(".tsx") && !/__tests__|\.stories\.|^ui\//.test(file))
      .filter((file) =>
        [...read(file).matchAll(/<Label\b(?:=>|[^>])*>/g)].some(([tag]) =>
          /(?<![\w-])(?:sm:)?(?:text-(?:xs|sm|base|lg)|font-(?:normal|medium|semibold|bold))(?![\w-])/.test(tag),
        ),
      );
    expect(offenders).toEqual([]);
  });
});
