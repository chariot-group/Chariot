import { describe, expect, it } from "vitest";
import { ROUND_DURATION_SECONDS } from "@/components/initiativeTracker/conditionDuration";
import {
  buildCombatantLink,
  buildConcentrationLink,
  normalizeStateLinkFields,
} from "@/components/initiativeTracker/stateLinks";
import { sanitizeBattleStateSnapshotForPlayers } from "@/components/initiativeTracker/utils";
import sessionReducer, {
  applyTrackerState,
  applyRemoteBattleState,
  createInitiativeTrackerRow,
  nextBattleTurn,
  normalizeInitiativeTrackerConditionEntry,
  removeInitiativeTrackerRow,
  setInitiativeTrackerRows,
  setTrackerStateLink,
  startBattle,
  updateInitiativeTrackerRow,
  type BattleStateSnapshot,
  type InitiativeTrackerRow,
} from "@/store/slices/sessionSlice";

type State = ReturnType<typeof sessionReducer>;

const CASTER = "g1:marion";
const ALLY = "g1:david";
const OTHER = "g1:lea";
const invisibility = { id: "conc-1", spellName: "Invisibilité" };
const link = buildConcentrationLink(CASTER, invisibility);

const row = (id: string, initiative: number, overrides: Partial<InitiativeTrackerRow> = {}): InitiativeTrackerRow => ({
  ...createInitiativeTrackerRow({
    groupId: "g1",
    groupLabel: "Groupe",
    characterId: id.slice(3),
    firstname: id.slice(3),
    lastname: "",
    surname: "",
    initiative,
    hitPoints: 10,
    maxHitPoints: 10,
    armorClass: 12,
    kind: "player",
  }),
  id,
  ...overrides,
});

const run = (state: State | undefined, ...actions: Parameters<typeof sessionReducer>[1][]): State =>
  actions.reduce<State | undefined>((current, action) => sessionReducer(current, action), state) as State;

/** Marion concentrates; David is invisible and Léa blessed, both through her spell. */
const battle = (caster: Partial<InitiativeTrackerRow> = {}): State =>
  run(
    undefined,
    setInitiativeTrackerRows([
      row(CASTER, 20, { concentration: invisibility, ...caster }),
      row(ALLY, 15, { conditions: [{ condition: "invisible", link }, { condition: "prone" }] }),
      row(OTHER, 10, { customEffects: [{ effectId: "fx", name: "Béni", link }] }),
    ]),
    startBattle(),
  );

const find = (state: State, id: string) => state.initiativeTrackerRows.find((item) => item.id === id);
const update = (id: string, changes: Partial<InitiativeTrackerRow>) => updateInitiativeTrackerRow({ id, changes });

const expectLinkedStatesRemoved = (state: State) => {
  expect(find(state, ALLY)?.conditions).toEqual([{ condition: "prone" }]);
  expect(find(state, OTHER)?.customEffects).toEqual([]);
};

describe("FR-tracker-concentration — concentration → linked states", () => {
  it("nominal: ending the concentration removes its states on every target and keeps unlinked ones", () => {
    expectLinkedStatesRemoved(run(battle(), update(CASTER, { concentration: null })));
  });

  it("edge: replacing the spell removes the previous links, renaming keeps them", () => {
    const replaced = run(battle(), update(CASTER, { concentration: { id: "conc-2", spellName: "Hâte" } }));
    expectLinkedStatesRemoved(replaced);
    expect(find(replaced, CASTER)?.concentration?.spellName).toBe("Hâte");

    const renamed = run(battle(), update(CASTER, { concentration: { ...invisibility, spellName: "Invisibility" } }));
    expect(find(renamed, ALLY)?.conditions).toHaveLength(2);
    expect(find(renamed, OTHER)?.customEffects).toHaveLength(1);
  });

  it("edge: an unconscious caster and a caster leaving the tracker both propagate", () => {
    expectLinkedStatesRemoved(run(battle(), update(CASTER, { hitPoints: 0 })));
    expectLinkedStatesRemoved(run(battle(), removeInitiativeTrackerRow(CASTER)));
  });
});

describe("FR-tracker-concentration — linked states → concentration", () => {
  it("nominal: the concentration survives until its last linked state ends", () => {
    const first = run(battle(), update(ALLY, { conditions: [] }));
    expect(find(first, CASTER)?.concentration).toEqual(invisibility);

    const last = run(first, update(OTHER, { customEffects: [] }));
    expect(find(last, CASTER)?.concentration).toBeNull();
  });

  it("edge: removing the targets from the tracker ends the concentration with the last one", () => {
    const first = run(battle(), removeInitiativeTrackerRow(ALLY));
    expect(find(first, CASTER)?.concentration).toEqual(invisibility);
    expect(find(run(first, removeInitiativeTrackerRow(OTHER)), CASTER)?.concentration).toBeNull();
  });

  it("edge: an expired duration ends the concentration and its pending save", () => {
    let state = run(
      battle({ pendingConcentrationCheck: { damageAmount: 4, dc: 10 } }),
      update(OTHER, { customEffects: [] }),
      update(ALLY, {
        conditions: [
          {
            condition: "invisible",
            link,
            duration: { amount: 1, unit: "rounds" },
            remainingSeconds: ROUND_DURATION_SECONDS,
          },
        ],
      }),
    );
    expect(find(state, CASTER)?.concentration).toEqual(invisibility);

    state = run(state, nextBattleTurn(), nextBattleTurn(), nextBattleTurn());
    expect(state.currentRound).toBe(2);
    expect(find(state, ALLY)?.conditions).toEqual([]);
    expect(find(state, CASTER)?.concentration).toBeNull();
    expect(find(state, CASTER)?.pendingConcentrationCheck).toBeNull();
  });

  it("guard: a concentration without any link is unaffected by state changes", () => {
    const state = run(
      undefined,
      setInitiativeTrackerRows([
        row(CASTER, 20, { concentration: invisibility }),
        row(ALLY, 15, { conditions: [{ condition: "prone" }] }),
      ]),
      startBattle(),
      update(ALLY, { conditions: [] }),
    );
    expect(find(state, CASTER)?.concentration).toEqual(invisibility);
  });
});

describe("FR-tracker-concentration — states caused by a combatant", () => {
  const grabbed = { condition: "grappled" as const, link: buildCombatantLink(CASTER) };
  const grapple = (...rowIds: string[]) => applyTrackerState({ rowIds, condition: grabbed });

  it("nominal: one action applies the state to several combatants", () => {
    const state = run(battle(), grapple(ALLY, OTHER));
    expect(find(state, ALLY)?.conditions).toContainEqual(grabbed);
    expect(find(state, OTHER)?.conditions).toEqual([grabbed]);
    expect(find(state, CASTER)?.conditions).toEqual([]);
  });

  it("nominal: the state ends when its source is unconscious, dead or gone", () => {
    for (const end of [
      update(CASTER, { hitPoints: 0 }),
      update(CASTER, { kind: "npc", hitPoints: 0 }),
      removeInitiativeTrackerRow(CASTER),
    ]) {
      expect(find(run(battle(), grapple(OTHER), end), OTHER)?.conditions).toEqual([]);
    }
  });

  it("edge: the state survives the source's concentration, and its end leaves that concentration untouched", () => {
    const withoutSpell = run(battle(), grapple(OTHER), update(CASTER, { concentration: null }));
    expect(find(withoutSpell, OTHER)?.conditions).toEqual([grabbed]);

    const released = run(battle(), grapple(OTHER), update(OTHER, { conditions: [] }));
    expect(find(released, CASTER)?.concentration).toEqual(invisibility);
  });

  it("edge: applying a state again replaces it instead of duplicating it", () => {
    const fx = { effectId: "fx", name: "Béni", duration: { amount: 1, unit: "minutes" as const } };
    const state = run(battle(), grapple(OTHER), grapple(OTHER), applyTrackerState({ rowIds: [OTHER], customEffect: fx }));
    expect(find(state, OTHER)?.conditions).toEqual([grabbed]);
    expect(find(state, OTHER)?.customEffects).toEqual([fx]);
  });

  it("failure: a source already at 0 HP, or a combat not started, applies the state without link", () => {
    const down = run(battle(), update(CASTER, { hitPoints: 0 }), grapple(OTHER));
    expect(find(down, OTHER)?.conditions[0]?.link).toBeUndefined();

    const notStarted = run(undefined, setInitiativeTrackerRows([row(CASTER, 20), row(OTHER, 10)]), grapple(OTHER));
    expect(find(notStarted, OTHER)?.conditions[0]).toMatchObject({ condition: "grappled" });
    expect(find(notStarted, OTHER)?.conditions[0]?.link).toBeUndefined();
  });
});

describe("FR-tracker-concentration — linking a state already on a row", () => {
  const setLink = (next: typeof link | null, key = "prone") =>
    setTrackerStateLink({ rowId: ALLY, state: { kind: "condition", key }, link: next });

  it("nominal: a linked state follows the concentration", () => {
    const state = run(battle(), setLink(link), update(CASTER, { concentration: null }));
    expect(find(state, ALLY)?.conditions).toEqual([]);
  });

  it("edge: unlinking the last state keeps both the state and the concentration", () => {
    const state = run(battle(), update(OTHER, { customEffects: [] }), setLink(null, "invisible"));
    expect(find(state, ALLY)?.conditions).toEqual([{ condition: "invisible" }, { condition: "prone" }]);
    expect(find(state, CASTER)?.concentration).toEqual(invisibility);
  });

  it("failure: a link to an ended concentration is ignored", () => {
    const state = run(battle(), setLink(buildConcentrationLink(CASTER, { id: "old" })));
    expect(find(state, ALLY)?.conditions[1]).toEqual({ condition: "prone" });
  });
});

describe("FR-tracker-concentration — linked states in player snapshots", () => {
  const snapshot = (state: State): BattleStateSnapshot =>
    sanitizeBattleStateSnapshotForPlayers({
      initiativeTrackerRows: state.initiativeTrackerRows,
      battleInitialized: true,
      battleStarted: true,
      activeTurnRowId: state.activeTurnRowId,
      currentRound: state.currentRound,
      allowPlayerInitiativeInput: false,
    });
  const disclose = (state: State, changes: Partial<InitiativeTrackerRow["playerFieldVisibility"]> = {}): State => ({
    ...state,
    initiativeTrackerRows: state.initiativeTrackerRows.map((item) => ({
      ...item,
      playerFieldVisibility: {
        ...item.playerFieldVisibility,
        name: true,
        conditions: true,
        concentration: true,
        ...(item.id === CASTER ? changes : {}),
      },
    })),
  });
  const allyState = (state: BattleStateSnapshot) =>
    state.initiativeTrackerRows.find((item) => item.id === ALLY)?.conditions[0];

  it("nominal: players get the spell and caster names, never the link itself", () => {
    expect(allyState(snapshot(disclose(battle())))).toEqual({
      condition: "invisible",
      source: { sourceName: "marion", spellName: "Invisibilité", concentrationId: "conc-1" },
    });
  });

  it("guard: a hidden source is stripped, and only the spell when just the concentration is hidden", () => {
    expect(allyState(snapshot(disclose(battle(), { name: false })))).toEqual({ condition: "invisible" });
    expect(allyState(snapshot(disclose(battle(), { concentration: false })))).toEqual({
      condition: "invisible",
      source: { sourceName: "marion" },
    });
    const hiddenRow = disclose(battle());
    hiddenRow.initiativeTrackerRows = hiddenRow.initiativeTrackerRows.map((item) =>
      item.id === CASTER ? { ...item, visible: false } : item,
    );
    expect(allyState(snapshot(hiddenRow))).toEqual({ condition: "invisible" });
  });

  it("edge: a player never propagates locally and converges on the GM snapshot after a reconnect", () => {
    const gm = disclose(battle());
    const player = run(undefined, applyRemoteBattleState(snapshot(gm)), update(CASTER, { concentration: null }));
    expect(find(player, ALLY)?.conditions).toHaveLength(2);

    const ended = run(gm, update(CASTER, { concentration: null }));
    const reconnected = run(player, applyRemoteBattleState(snapshot(ended)));
    expect(find(reconnected, CASTER)?.concentration).toBeNull();
    expectLinkedStatesRemoved(reconnected);
  });
});

describe("FR-tracker-concentration — link rehydration", () => {
  it("nominal: links survive normalization; failure: invalid ones are dropped", () => {
    expect(normalizeInitiativeTrackerConditionEntry({ condition: "invisible", link })).toEqual({
      condition: "invisible",
      link,
    });
    expect(normalizeStateLinkFields({ link: { kind: "combatant", sourceRowId: " " }, source: {} })).toEqual({});
  });
});
