import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";

describe("FR-frontend-design — autocomplete fields expose the combobox role", () => {
  it.each(["combobox-input.tsx", "tag-input.tsx", "dice-input.tsx"])("%s", (file) => {
    const source = fs.readFileSync(path.join(process.cwd(), "src/components/ui", file), "utf8");
    expect(source).toMatch(/role="combobox"\s+aria-autocomplete="list"/);
  });
});
