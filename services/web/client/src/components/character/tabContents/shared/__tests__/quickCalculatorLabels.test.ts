import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";

const read = (file: string) => fs.readFileSync(path.join(process.cwd(), file), "utf8");
const messages = (locale: string) => JSON.parse(read(`messages/${locale}.json`)).characterDetail.edit;

describe("FR-frontend-design — translated quick calculator labels", () => {
  it.each(["StatisticsUpdate.tsx", "NpcStatisticsUpdate.tsx"])("%s hardcodes no English label", (file) => {
    const source = read(`src/components/character/tabContents/shared/${file}`);
    expect(source).not.toMatch(/quick calculator`|\} value`/);
    expect(source).toContain('tEdit("quickCalculatorFor"');
    expect(source).toContain('tEdit("quickCalculatorValue"');
  });

  it.each(["fr", "en", "es"])("%s provides both labels with the field name", (locale) => {
    expect(messages(locale).quickCalculatorFor).toContain("{field}");
    expect(messages(locale).quickCalculatorValue).toContain("{field}");
  });
});
