import { describe, expect, it } from "vitest";
import { fieldRuns, fieldWidth } from "@/lib/characterBuilder/pageLayout";
import type { EvaluatedField } from "@/lib/rulesetEngine/types";

/**
 * Field widths of a builder card: runs of same-width fields, each starting a new row.
 * @see FR-ruleset-character-builder — Web builder UI (Field widths)
 */

const field = (id: string, type: EvaluatedField["type"], multiline = false) =>
  ({
    id,
    type,
    label: id,
    required: false,
    locked: false,
    suggestion: null,
    value: null,
    answered: false,
    ...(multiline ? { config: { multiline: true } } : {}),
  }) as EvaluatedField;

const ids = (runs: EvaluatedField[][]) => runs.map((run) => run.map((item) => item.id));

describe("builder page layout — field widths", () => {
  it("nominal: short inputs, long texts and choice lists get their width", () => {
    expect(fieldWidth(field("name", "text"))).toBe("short");
    expect(fieldWidth(field("level", "number"))).toBe("short");
    expect(fieldWidth(field("story", "text", true))).toBe("long");
    expect(fieldWidth(field("alignment", "entitySelect"))).toBe("full");
  });

  it("edge: a long text after short inputs starts its own row (appearance card)", () => {
    const runs = fieldRuns([
      field("age", "text"),
      field("skin", "text"),
      field("hair", "text"),
      field("appearance", "text", true),
    ]);
    expect(ids(runs)).toEqual([["age", "skin", "hair"], ["appearance"]]);
  });

  it("edge: consecutive long texts share their run, a choice list splits the runs", () => {
    const runs = fieldRuns([
      field("firstname", "text"),
      field("alignment", "entitySelect"),
      field("traits", "text", true),
      field("ideals", "text", true),
    ]);
    expect(ids(runs)).toEqual([["firstname"], ["alignment"], ["traits", "ideals"]]);
    expect(fieldRuns([])).toEqual([]);
  });
});
