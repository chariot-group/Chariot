import { describe, expect, it } from "vitest";
import {
  filterMoveTargetGroups,
  sortMoveTargetGroups,
  type MoveTargetGroup,
} from "@/components/dialogs/MoveCharacterDialog";

const group = (id: string, label: string, isArchived = false): MoveTargetGroup =>
  ({
    _id: id,
    label,
    characters: [],
    isArchived,
  }) as unknown as MoveTargetGroup;

describe("filterMoveTargetGroups", () => {
  it("excludes the current group from move targets", () => {
    const groups = [group("g1", "Alpha"), group("g2", "Beta"), group("g3", "Gamma")];

    expect(filterMoveTargetGroups(groups, "g2")).toEqual([group("g1", "Alpha"), group("g3", "Gamma")]);
  });

  it("returns an empty list when only the current group exists", () => {
    expect(filterMoveTargetGroups([group("g1", "Solo")], "g1")).toEqual([]);
  });
});

describe("sortMoveTargetGroups", () => {
  it("lists active groups before archived groups", () => {
    const sorted = sortMoveTargetGroups([
      group("a2", "Beta", true),
      group("a1", "Alpha", true),
      group("g2", "Delta"),
      group("g1", "Charlie"),
    ]);

    expect(sorted.map((item) => item._id)).toEqual(["g1", "g2", "a1", "a2"]);
  });
});
