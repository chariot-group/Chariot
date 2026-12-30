import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";

const read = (file: string) => fs.readFileSync(path.join(process.cwd(), "src/components/ui", file), "utf8");

describe("FR-frontend-design — invalid field border", () => {
  it.each(["input.tsx", "textarea.tsx", "select.tsx"])("%s gives an invalid field a width and the error color", (file) => {
    expect(read(file)).toMatch(/aria-invalid:border aria-invalid:border-destructive/);
  });

  it("applies both to the number field frame", () => {
    const source = read("number-input.tsx");
    expect(source).toContain("has-[input[aria-invalid=true]]:border ");
    expect(source).toContain("has-[input[aria-invalid=true]]:border-destructive");
  });

  it.each(["input.tsx", "textarea.tsx", "select.tsx"])("%s draws no error border on a valid field", (file) => {
    expect(read(file)).not.toMatch(/(?<![:\w-])border-destructive/);
  });
});
