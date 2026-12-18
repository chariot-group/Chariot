"use client";

import { TabsContent } from "@/components/ui/tabs";
import CharacterInventoryTabContent from "@/components/character/tabContents/inventory/CharacterInventoryTabContent";
import CharacterHistoryTabContent from "@/components/character/tabContents/history/CharacterHistoryTabContent";
import CharacterBattleTabContent from "@/components/character/tabContents/battle/CharacterBattleTabContent";
import CharacterGeneralTabContent from "@/components/character/tabContents/general/CharacterGeneralTabContent";
import CharacterMagicTabContent from "@/components/character/tabContents/magic/CharacterMagicTabContent";
import CharacterCompanionsTabContent from "@/components/character/tabContents/companions/CharacterCompanionsTabContent";
import { tabsForCharacterSheet, TAB_COLORS, type CharacterTab } from "@/components/character/CharacterTabs";
import { UseCharacterFormReturn } from "@/hooks/useCharacterForm";
import { NPC, Player } from "@/types/character";
import { isPlayer } from "@/utils/global.utils";
import { cn } from "@/lib/utils";
import {
    MAGIC_TAB_BODY_CLASS,
    MAGIC_TAB_PANEL_CLASS,
} from "@/components/character/tabContents/magic/shared/spellList";
import { INVENTORY_EDIT_PANEL_CLASS } from "@/components/character/tabContents/inventory/shared/inventoryBentoLayout";
import { useAppSelector } from "@/store/hooks";
import { selectContextMode } from "@/store/slices/environmentSlice";
import type { ReactNode } from "react";
interface CharacterTabPanelsProps {
    character: Player | NPC;
    form: UseCharacterFormReturn["form"];
    isEditing: boolean;
    onCharacterUpdate?: (updated?: Player | NPC) => void;
    /** @see FR-session-player-companion-combatants */
    showSessionGmCompanionsTab?: boolean;
    liaisonActionsEnabled?: boolean;
    /** Avatar shown in the General tab « Personnage » card. @see FR-character-detail-view */
    generalAvatar?: ReactNode;
    /** Tabs to show instead of the context ones (guest sheet: no companions, FR-character-builder-guest). */
    tabs?: readonly CharacterTab[];
}

export default function CharacterTabPanels({
    character,
    form,
    isEditing,
    onCharacterUpdate,
    showSessionGmCompanionsTab = false,
    liaisonActionsEnabled = true,
    generalAvatar,
    tabs: tabsOverride,
}: CharacterTabPanelsProps) {
    const contextMode = useAppSelector(selectContextMode);
    const tabs: readonly CharacterTab[] = tabsOverride ?? tabsForCharacterSheet(
        isPlayer(character),
        contextMode === "player",
        showSessionGmCompanionsTab,
    );

    return (
        <>
            {tabs.map((tab) => (
                <TabsContent
                    key={tab}
                    value={tab}
                    className={cn(
                        "mt-0 flex-none focus:outline-none",
                        tab === "magic" && MAGIC_TAB_PANEL_CLASS,
                        tab === "inventory" && isEditing && INVENTORY_EDIT_PANEL_CLASS,
                    )}
                    role="tabpanel"
                    id={`${tab}-content`}
                    aria-labelledby={tab}
                    tabIndex={0}>
                    {(() => {
                        switch (tab) {
                            case "general":
                                return (
                                    <CharacterGeneralTabContent
                                        character={character}
                                        accentColor={TAB_COLORS[tab]}
                                        form={form}
                                        isEditing={isEditing}
                                        onCharacterUpdate={onCharacterUpdate}
                                        avatar={generalAvatar}
                                    />
                                );
                            case "battle":
                                return (
                                    <CharacterBattleTabContent
                                        character={character}
                                        accentColor={TAB_COLORS[tab]}
                                        form={form}
                                        isEditing={isEditing}
                                        onCharacterUpdate={onCharacterUpdate}
                                    />
                                );
                            case "magic":
                                return (
                                    <div className={MAGIC_TAB_BODY_CLASS}>
                                        <CharacterMagicTabContent
                                            character={character}
                                            accentColor={TAB_COLORS[tab]}
                                            form={form}
                                            isEditing={isEditing}
                                            onCharacterUpdate={onCharacterUpdate}
                                        />
                                    </div>
                                );
                            case "inventory":
                                return (
                                    <CharacterInventoryTabContent
                                        character={character}
                                        accentColor={TAB_COLORS[tab]}
                                        form={form}
                                        isEditing={isEditing}
                                        onCharacterUpdate={onCharacterUpdate}
                                    />
                                );
                            case "history":
                                return (
                                    <CharacterHistoryTabContent
                                        character={character}
                                        accentColor={TAB_COLORS[tab]}
                                        form={form}
                                        isEditing={isEditing}
                                    />
                                );
                            case "companions":
                                return isPlayer(character) &&
                                    (contextMode === "player" || showSessionGmCompanionsTab) ? (
                                    <CharacterCompanionsTabContent
                                        player={character}
                                        liaisonActionsEnabled={liaisonActionsEnabled}
                                    />
                                ) : null;
                            default:
                                return null;
                        }
                    })()}
                </TabsContent>
            ))}
        </>
    );
}
