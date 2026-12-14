import { isNameLabelValid } from "@/lib/nameLabel";

/** Select value of the « Créer un groupe » entry of the move dialog. @see FR-sidebar-context-actions */
export const MOVE_NEW_GROUP_VALUE = "__new_group__";

export type MoveTarget = { kind: "existing"; groupId: string } | { kind: "new"; label: string };

/**
 * Resolves what the move dialog will do: an existing group, a group to create (« Créer un groupe » chosen, or no other
 * group available), or nothing yet (no choice, empty or invalid name).
 * @see FR-sidebar-context-actions (Move character)
 */
export function resolveMoveTarget(params: {
  selectedValue: string | null;
  hasOtherGroups: boolean;
  newGroupName: string;
}): MoveTarget | null {
  const { selectedValue, hasOtherGroups, newGroupName } = params;
  const createsGroup = !hasOtherGroups || selectedValue === MOVE_NEW_GROUP_VALUE;

  if (createsGroup) {
    const label = newGroupName.trim();
    return isNameLabelValid(label) ? { kind: "new", label } : null;
  }

  return selectedValue ? { kind: "existing", groupId: selectedValue } : null;
}

export type MoveWithOptionalNewGroupResult =
  | { status: "moved"; targetGroupId: string; createdGroup: boolean }
  | { status: "createFailed"; error: unknown }
  | { status: "moveFailed"; error: unknown; targetGroupId: string; createdGroup: boolean };

/**
 * Creates the target group when needed, then moves the character. A failed creation moves nothing; a failed move keeps
 * the group that was just created.
 * @see FR-sidebar-context-actions (Move character)
 */
export async function moveCharacterToNewOrExistingGroup(params: {
  target: MoveTarget;
  createGroup: (label: string) => Promise<{ _id: string }>;
  move: (targetGroupId: string) => Promise<void>;
}): Promise<MoveWithOptionalNewGroupResult> {
  const { target, createGroup, move } = params;
  let targetGroupId: string;
  const createdGroup = target.kind === "new";

  if (target.kind === "new") {
    try {
      targetGroupId = (await createGroup(target.label))._id;
    } catch (error) {
      return { status: "createFailed", error };
    }
  } else {
    targetGroupId = target.groupId;
  }

  try {
    await move(targetGroupId);
  } catch (error) {
    return { status: "moveFailed", error, targetGroupId, createdGroup };
  }

  return { status: "moved", targetGroupId, createdGroup };
}
