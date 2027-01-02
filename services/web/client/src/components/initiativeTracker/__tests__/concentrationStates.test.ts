import { configureStore } from "@reduxjs/toolkit";
import { describe, expect, it } from "vitest";
import {
  applyPlayerConcentrationStates,
  listLinkedConcentrationStates,
  listPlayerConcentrationStates,
  rememberPlayerConcentrationStates,
  resolveTargetChanges,
} from "@/components/initiativeTracker/concentrationStates";
import { SESSION_PARTICIPANTS_GROUP_ID } from "@/components/initiativeTracker/constants";
import { sanitizeBattleStateSnapshotForPlayers } from "@/components/initiativeTracker/utils";
import sessionReducer, {
  appendInitiativeTrackerRows,
  applyRemoteBattleState,
  createInitiativeTrackerRow,
  selectBattleStateSnapshot,
  startBattle,
  updateInitiativeTrackerRow,
} from "@/store/slices/sessionSlice";

const buildRow = (characterId: string, groupId: string, visible = true) => ({
  ...createInitiativeTrackerRow({
    groupId, groupLabel: "G", characterId, firstname: characterId, lastname: "", surname: "",
    hitPoints: 5, maxHitPoints: 5, armorClass: 10, kind: "player",
  }),
  visible,
});

const marion = buildRow("marion", SESSION_PARTICIPANTS_GROUP_ID);
const ogre = buildRow("ogre", "g1");
const hidden = buildRow("hidden", "g1", false);
const participants = [
  { userId: "u-marion", characterId: "marion", status: "connected" },
  { userId: "u-gm", characterId: null, status: "gameMaster" },
] as Parameters<typeof applyPlayerConcentrationStates>[1];

const setup = () => {
  const store = configureStore({ reducer: { session: sessionReducer } });
  store.dispatch(appendInitiativeTrackerRows([marion, ogre, hidden]));
  store.dispatch(startBattle());
  store.dispatch(
    updateInitiativeTrackerRow({ id: marion.id, changes: { concentration: { id: "c1", spellName: "Hex" } } }),
  );
  const rowOf = (id: string) => store.getState().session.initiativeTrackerRows.find((row) => row.id === id)!;
  const submit = (overrides: Partial<Parameters<typeof applyPlayerConcentrationStates>[3]> = {}, userId = "u-marion") =>
    applyPlayerConcentrationStates(store as never, participants, userId, {
      characterId: "marion",
      concentrationId: "c1",
      targetRowIds: [ogre.id],
      state: { kind: "customEffect", name: "Hex" },
      ...overrides,
    });
  return { store, rowOf, submit };
};

describe("FR-tracker-concentration — state given by a player's spell", () => {
  it("nominal: the GM client applies it, and it ends with the concentration", () => {
    const { store, rowOf, submit } = setup();
    expect(submit()).toBe(true);
    expect(rowOf(ogre.id).customEffects?.map((entry) => entry.name)).toEqual(["Hex"]);

    store.dispatch(updateInitiativeTrackerRow({ id: marion.id, changes: { concentration: null } }));
    expect(rowOf(ogre.id).customEffects).toEqual([]);
  });

  it("nominal: full round trip, from the player's own tracker back to it", () => {
    const { store: gm, submit } = setup();
    const player = configureStore({ reducer: { session: sessionReducer } });
    const sync = () =>
      player.dispatch(
        applyRemoteBattleState(
          JSON.parse(JSON.stringify(sanitizeBattleStateSnapshotForPlayers(selectBattleStateSnapshot(gm.getState() as never)))),
        ),
      );
    const findPlayerRow = (characterId: string) =>
      player.getState().session.initiativeTrackerRows.find((row) => row.characterId === characterId)!;
    gm.dispatch(
      updateInitiativeTrackerRow({
        id: ogre.id,
        changes: { playerFieldVisibility: { ...ogre.playerFieldVisibility, conditions: true } },
      }),
    );
    sync();

    expect(submit({ targetRowIds: [findPlayerRow("ogre").id] })).toBe(true);
    sync();
    expect(findPlayerRow("ogre").customEffects?.map((entry) => entry.name)).toEqual(["Hex"]);
  });

  it("race: an answer about a replaced concentration is ignored", () => {
    const { store, rowOf, submit } = setup();
    store.dispatch(
      updateInitiativeTrackerRow({ id: marion.id, changes: { concentration: { id: "c2", spellName: "Bless" } } }),
    );
    expect(submit()).toBe(false);
    expect(rowOf(ogre.id).customEffects ?? []).toEqual([]);
  });

  it("guard: combatants hidden from players are never affected", () => {
    const { rowOf, submit } = setup();
    expect(submit({ targetRowIds: [hidden.id] })).toBe(false);
    expect(submit({ targetRowIds: [hidden.id, ogre.id] })).toBe(true);
    expect(rowOf(hidden.id).customEffects ?? []).toEqual([]);
  });

  it("failure: refuses another character, an unknown user and an unknown condition", () => {
    const { submit } = setup();
    expect(submit({ characterId: "ogre" })).toBe(false);
    expect(submit({}, "u-stranger")).toBe(false);
    expect(submit({ state: { kind: "condition", condition: "flying" } })).toBe(false);
  });

  it("edge: moving the state to another target keeps the concentration", () => {
    const { rowOf, submit } = setup();
    submit();
    expect(submit({ targetRowIds: [marion.id], removedRowIds: [ogre.id] })).toBe(true);
    expect(rowOf(ogre.id).customEffects).toEqual([]);
    expect(rowOf(marion.id).customEffects).toHaveLength(1);
    expect(rowOf(marion.id).concentration?.id).toBe("c1");
  });

  it("edge: taking the state back from its last target ends the concentration", () => {
    const { rowOf, submit } = setup();
    submit();
    expect(submit({ targetRowIds: [], removedRowIds: [ogre.id] })).toBe(true);
    expect(rowOf(ogre.id).customEffects).toEqual([]);
    expect(rowOf(marion.id).concentration).toBeNull();
  });

  it("nominal: unchecking counts as a change, an untouched list does not", () => {
    const current = new Set(["p1"]);
    expect(resolveTargetChanges(["p1", "p2"], current, {}).hasChanges).toBe(false);
    expect(resolveTargetChanges(["p1", "p2"], current, { p1: false })).toEqual({
      checkedRowIds: [], targetRowIds: [], removedRowIds: ["p1"], hasChanges: true,
    });
    expect(resolveTargetChanges(["p1", "p2"], current, { p1: false, p2: true })).toEqual({
      checkedRowIds: ["p2"], targetRowIds: ["p2"], removedRowIds: ["p1"], hasChanges: true,
    });
    expect(resolveTargetChanges(["p1", "p2"], current, { p2: false }).hasChanges).toBe(false);
  });

  it("guard: the same state from another cause is not taken back", () => {
    const { store, rowOf, submit } = setup();
    store.dispatch(updateInitiativeTrackerRow({ id: ogre.id, changes: { conditions: [{ condition: "prone" }] } }));
    submit({ targetRowIds: [], removedRowIds: [ogre.id], state: { kind: "condition", condition: "prone" } });
    expect(rowOf(ogre.id).conditions).toHaveLength(1);
  });
});

describe("FR-tracker-concentration — who already has the state", () => {
  const state = { kind: "customEffect" as const, name: "Hex" };
  const playerRows = (rows: Parameters<typeof listPlayerConcentrationStates>[0]) =>
    sanitizeBattleStateSnapshotForPlayers({
      initiativeTrackerRows: rows,
      battleInitialized: true,
      battleStarted: true,
      activeTurnRowId: null,
      currentRound: 1,
      allowPlayerInitiativeInput: false,
    }).initiativeTrackerRows;

  it("nominal: found by the GM, and by players where states are shown", () => {
    const { store, submit } = setup();
    submit({ targetRowIds: [marion.id] });
    const rows = store.getState().session.initiativeTrackerRows;
    expect(listLinkedConcentrationStates(rows, "c1")).toEqual([{ rowId: marion.id, state }]);
    expect(listPlayerConcentrationStates(playerRows(rows), "c1")).toEqual([{ rowId: marion.id, state }]);
    expect(listLinkedConcentrationStates(rows, "other")).toEqual([]);
  });

  it("edge: a player finds their own answers on a combatant whose states are hidden", () => {
    const { store, submit } = setup();
    submit();
    const rows = playerRows(store.getState().session.initiativeTrackerRows);
    expect(listPlayerConcentrationStates(rows, "c1")).toEqual([]);

    rememberPlayerConcentrationStates({ concentrationId: "c1", targetRowIds: [ogre.id], state });
    expect(listPlayerConcentrationStates(rows, "c1")).toEqual([{ rowId: ogre.id, state }]);
    expect(listPlayerConcentrationStates(rows, "c2")).toEqual([]);

    rememberPlayerConcentrationStates({ concentrationId: "c1", targetRowIds: [], removedRowIds: [ogre.id], state });
    expect(listPlayerConcentrationStates(rows, "c1")).toEqual([]);
  });
});
