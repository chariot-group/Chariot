import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  MOVE_NEW_GROUP_VALUE,
  moveCharacterToNewOrExistingGroup,
  resolveMoveTarget,
} from "@/lib/moveCharacterToNewOrExistingGroup";

const read = (file: string) => readFileSync(resolve(process.cwd(), "src", file), "utf8");

/** @see FR-sidebar-context-actions (Move character) */
describe("FR-sidebar-context-actions — move target", () => {
  it("nominal: an existing group is chosen from the select", () => {
    expect(resolveMoveTarget({ selectedValue: "g2", hasOtherGroups: true, newGroupName: "" })).toEqual({
      kind: "existing",
      groupId: "g2",
    });
  });

  it("edge: with no other group, the trimmed name creates a group", () => {
    expect(resolveMoveTarget({ selectedValue: null, hasOtherGroups: false, newGroupName: "  Renforts " })).toEqual({
      kind: "new",
      label: "Renforts",
    });
  });

  it("edge: « Créer un groupe » chosen among other groups also creates one", () => {
    expect(
      resolveMoveTarget({ selectedValue: MOVE_NEW_GROUP_VALUE, hasOtherGroups: true, newGroupName: "Bis" }),
    ).toEqual({ kind: "new", label: "Bis" });
  });

  it("guard: nothing chosen, an empty or too long name gives no target", () => {
    expect(resolveMoveTarget({ selectedValue: null, hasOtherGroups: true, newGroupName: "x" })).toBeNull();
    expect(resolveMoveTarget({ selectedValue: null, hasOtherGroups: false, newGroupName: "   " })).toBeNull();
    expect(resolveMoveTarget({ selectedValue: null, hasOtherGroups: false, newGroupName: "a".repeat(51) })).toBeNull();
  });
});

describe("FR-sidebar-context-actions — move with optional new group", () => {
  it("nominal: creates the group then moves the character into it", async () => {
    const createGroup = vi.fn().mockResolvedValue({ _id: "new-g" });
    const move = vi.fn().mockResolvedValue(undefined);

    const result = await moveCharacterToNewOrExistingGroup({ target: { kind: "new", label: "A" }, createGroup, move });

    expect(createGroup).toHaveBeenCalledWith("A");
    expect(move).toHaveBeenCalledWith("new-g");
    expect(result).toEqual({ status: "moved", targetGroupId: "new-g", createdGroup: true });
  });

  it("edge: an existing group is not created again", async () => {
    const createGroup = vi.fn();
    const move = vi.fn().mockResolvedValue(undefined);

    await moveCharacterToNewOrExistingGroup({ target: { kind: "existing", groupId: "g2" }, createGroup, move });

    expect(createGroup).not.toHaveBeenCalled();
    expect(move).toHaveBeenCalledWith("g2");
  });

  it("failure: a failed creation moves nothing", async () => {
    const error = new Error("boom");
    const move = vi.fn();

    const result = await moveCharacterToNewOrExistingGroup({
      target: { kind: "new", label: "A" },
      createGroup: vi.fn().mockRejectedValue(error),
      move,
    });

    expect(move).not.toHaveBeenCalled();
    expect(result).toEqual({ status: "createFailed", error });
  });

  it("failure: a failed move keeps the created group id", async () => {
    const result = await moveCharacterToNewOrExistingGroup({
      target: { kind: "new", label: "A" },
      createGroup: vi.fn().mockResolvedValue({ _id: "new-g" }),
      move: vi.fn().mockRejectedValue(new Error("move")),
    });

    expect(result).toMatchObject({ status: "moveFailed", targetGroupId: "new-g", createdGroup: true });
  });
});

describe("FR-sidebar-context-actions — move UI", () => {
  it("nominal: the move dialog uses the app select, never a search field", () => {
    const source = read("components/dialogs/MoveCharacterDialog.tsx");
    expect(source).toContain("<SelectTrigger");
    expect(source).not.toContain("SearchableSelect");
  });

  it("edge: the sidebar always offers « Déplacer » for a character in a group", () => {
    const source = read("components/layout/Sidebar/GroupList.tsx");
    expect(source).not.toContain("canMoveCharacterToAnotherGroup");
    expect(source).toMatch(/id: "move",/);
  });
});
