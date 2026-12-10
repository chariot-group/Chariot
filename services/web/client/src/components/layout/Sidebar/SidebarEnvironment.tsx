"use client";

import { SidebarLoadMoreButton } from "@/components/layout/Sidebar/SidebarLoadMoreButton";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setContextMode, selectContextMode, selectIsGmMode } from "@/store/slices/environmentSlice";
import { isSpaceChange } from "@/lib/spaceMode";
import {
  selectSelectedCampaignId,
  setSelectedCampaign,
  setGroupToOpen,
  clearSelectedCampaign,
} from "@/store/slices/campaignContextSlice";
import { useCampaigns } from "@/hooks/useCampaigns";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { BookOpen, ChevronDown, Loader2, PlusCircleIcon, User } from "lucide-react";
import { useTranslations } from "next-intl";
import { CreateCampaignDialog } from "@/components/dialogs/CreateCampaignDialog";
import { EditCampaignDialog } from "@/components/dialogs/EditCampaignDialog";
import { toast } from "react-toastify";
import { useRouter, usePathname } from "next/navigation";
import { useStore } from "react-redux";
import { RootState } from "@/store";
import NavigationService from "@/services/NavigationService";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { menuItemClassName, menuItemSelectedClassName } from "@/components/ui/menu-styles";
import * as React from "react";
import { Campaign } from "@/types/campaign";
import { SidebarItemWithActions } from "@/components/layout/Sidebar/shared/SidebarItemWithActions";
import { ConfirmDialog } from "@/components/layout/Sidebar/shared/ConfirmDialog";
import type { SidebarActionItem } from "@/components/layout/Sidebar/shared/sidebarActions.types";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { truncatedTextTooltipClassName, useIsTextTruncated } from "@/components/ui/truncated-text";
import { deleteCampaignFromSpaceMenu, restoreSpaceMenuFocus } from "@/components/layout/Sidebar/spaceMenu";

interface CampaignMenuButtonProps {
  label: string;
  isSelected: boolean;
  onSelect: () => void;
}

/**
 * Campaign row of the GM space menu: name always on one line, full name in a tooltip (hover and keyboard focus)
 * only when truncated. The selected background is drawn by the row wrapper so it also covers the touch overflow (⋮).
 */
function CampaignMenuButton({ label, isSelected, onSelect }: CampaignMenuButtonProps) {
  const { ref, truncated } = useIsTextTruncated<HTMLSpanElement>(label);
  const [tooltipOpen, setTooltipOpen] = React.useState(false);

  return (
    <Tooltip
      open={truncated && tooltipOpen}
      onOpenChange={setTooltipOpen}>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onSelect}
          aria-current={isSelected ? "true" : undefined}
          className={cn(
            menuItemClassName,
            // hover and selected backgrounds belong to the row wrapper (also covers the touch ⋮)
            "focus-visible:ring-1 focus-visible:ring-white/50 hover:bg-transparent",
            isSelected && "font-medium focus:bg-transparent",
          )}>
          <BookOpen
            className="h-4 w-4 shrink-0 text-white/60"
            aria-hidden="true"
          />
          <span
            ref={ref}
            className="min-w-0 flex-1 truncate text-left">
            {label}
          </span>
        </button>
      </TooltipTrigger>
      <TooltipContent
        side="right"
        className={truncatedTextTooltipClassName}>
        {label}
      </TooltipContent>
    </Tooltip>
  );
}

export default function SidebarEnvironment() {
  const t = useTranslations("sidebar");
  const router = useRouter();
  const pathname = usePathname();
  const locale = pathname?.split("/")[1] || "fr";
  const dispatch = useAppDispatch();
  const store = useStore<RootState>();
  const isGmMode = useAppSelector(selectIsGmMode);
  const selectedCampaignId = useAppSelector(selectSelectedCampaignId);
  const { campaigns, loading, hasMore, loadingMore, loadMoreCampaigns, deleteCampaign, refreshCampaigns } =
    useCampaigns({ autoFetch: false, pageSize: 5 });

  const [campaignToEdit, setCampaignToEdit] = React.useState<Campaign | null>(null);
  const [campaignPendingDelete, setCampaignPendingDelete] = React.useState<Campaign | null>(null);
  const [isDeletingCampaign, setIsDeletingCampaign] = React.useState(false);
  const [isCreateCampaignOpen, setIsCreateCampaignOpen] = React.useState(false);

  // FR-sidebar-context-actions « GM space menu closing »: the menu is controlled so that every completed
  // action closes it (a modal menu left open hides the rest of the page from assistive technologies).
  const [isSpaceMenuOpen, setIsSpaceMenuOpen] = React.useState(false);
  const [restoreFocusRequest, setRestoreFocusRequest] = React.useState(0);
  const spaceMenuTriggerRef = React.useRef<HTMLButtonElement>(null);

  const closeSpaceMenu = React.useCallback(() => {
    setIsSpaceMenuOpen(false);
    setRestoreFocusRequest((request) => request + 1);
  }, []);

  // Runs after the menu and dialog focus scopes have restored focus (their timers are set during the commit):
  // if focus was lost (element removed by the close or the navigation), give it back to the visible trigger.
  React.useEffect(() => {
    if (restoreFocusRequest === 0) return;
    const timer = window.setTimeout(() => {
      restoreSpaceMenuFocus(spaceMenuTriggerRef.current, document.activeElement, document.body);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [restoreFocusRequest]);

  /** Player space with no selected campaign; `replace` when leaving a page that no longer exists. */
  const goToPlayerSpace = React.useCallback(
    async (navigate: "push" | "replace") => {
      const announce = isSpaceChange(selectContextMode(store.getState()), "player");
      dispatch(setContextMode("player"));
      dispatch(clearSelectedCampaign());
      const destination = await NavigationService.determinePlayerSpaceDestination(
        locale,
        dispatch,
        store.getState.bind(store),
      );
      router[navigate](destination.path);
      if (announce) toast.info(t("environmentChanged", { space: t("playerSpace").toLocaleLowerCase() }));
    },
    [dispatch, locale, router, store, t],
  );

  const switchToPlayer = () => goToPlayerSpace("push");

  const handleCampaignSelect = async (campaignId: string) => {
    closeSpaceMenu();
    const announce = isSpaceChange(selectContextMode(store.getState()), "gm");
    dispatch(setSelectedCampaign(campaignId));
    dispatch(setContextMode("gm"));

    const destination = await NavigationService.determineSpaceDestination(campaignId, locale);
    if (destination.groupId) {
      dispatch(setGroupToOpen(destination.groupId));
    }
    router.push(destination.path);
    // FR-sidebar-navigation (Space change announcement): same toast as the switch to the Player space.
    if (announce) toast.info(t("environmentChanged", { space: t("gmSpace").toLocaleLowerCase() }));
  };

  const buildCampaignActions = React.useCallback(
    (campaign: Campaign): SidebarActionItem[] => [
      {
        id: "edit",
        label: t("edit"),
        onSelect: () => setCampaignToEdit(campaign),
      },
      {
        id: "delete",
        label: t("delete"),
        variant: "destructive",
        onSelect: () => setCampaignPendingDelete(campaign),
      },
    ],
    [t],
  );

  const handleConfirmDeleteCampaign = React.useCallback(async () => {
    if (!campaignPendingDelete || isDeletingCampaign) return;

    const deletedId = campaignPendingDelete._id;

    setIsDeletingCampaign(true);
    try {
      await deleteCampaignFromSpaceMenu({
        isDisplayed: selectedCampaignId === deletedId || !!pathname?.includes(`/campaigns/${deletedId}`),
        deleteCampaign: () => deleteCampaign(deletedId),
        refreshCampaigns,
        onDeleted: () => {
          setCampaignPendingDelete(null);
          closeSpaceMenu();
        },
        switchToPlayerSpace: () => goToPlayerSpace("replace"),
        leaveDeletedCampaign: async () => {
          dispatch(clearSelectedCampaign());
          const destination = await NavigationService.determinePostLoginDestination(
            locale,
            dispatch,
            store.getState.bind(store),
          );
          router.replace(destination.path);
        },
      });
    } finally {
      setIsDeletingCampaign(false);
    }
  }, [
    campaignPendingDelete,
    closeSpaceMenu,
    deleteCampaign,
    dispatch,
    goToPlayerSpace,
    isDeletingCampaign,
    locale,
    pathname,
    refreshCampaigns,
    router,
    selectedCampaignId,
    store,
  ]);

  const joueurActive = !isGmMode;

  return (
    <div
      className="flex gap-2"
      role="group"
      aria-label={t("yourSpaces")}>
      <button
        type="button"
        onClick={switchToPlayer}
        aria-pressed={joueurActive}
        aria-label={t("playerSpace")}
        className={cn(buttonVariants({ variant: joueurActive ? "primary" : "secondary" }), "min-w-0 flex-1")}>
        <User aria-hidden="true" />
        <span className="truncate">{t("playerSpaceShort")}</span>
      </button>

      <DropdownMenu
        open={isSpaceMenuOpen}
        onOpenChange={setIsSpaceMenuOpen}>
        <DropdownMenuTrigger asChild>
          <button
            ref={spaceMenuTriggerRef}
            type="button"
            aria-pressed={isGmMode}
            aria-label={t("gmSpace")}
            className={cn(buttonVariants({ variant: isGmMode ? "primary" : "secondary" }), "group min-w-0 flex-1")}>
            <BookOpen aria-hidden="true" />
            <span className="truncate">{t("gmSpaceAbbr")}</span>
            <ChevronDown
              // Turned by the trigger's own state only: the open mobile drawer also carries data-state="open".
              className="ml-auto size-3 transition-transform duration-150 group-data-[state=open]:rotate-180"
              aria-hidden="true"
            />
          </button>
        </DropdownMenuTrigger>

        <DropdownMenuContent
          align="start"
          sideOffset={8}
          className="w-(--radix-dropdown-menu-trigger-width) min-w-56 max-h-[min(24rem,70vh)] overflow-y-auto">
          {loading ? (
            <div className="flex justify-center py-3">
              <Loader2
                className="h-4 w-4 animate-spin text-white/50"
                aria-hidden
              />
            </div>
          ) : campaigns.length === 0 ? (
            <div className="px-3 py-2 text-xs text-white/40">{t("noCampaigns")}</div>
          ) : (
            <div className="flex flex-col gap-1">
              {campaigns.map((campaign) => {
                const isSelected = selectedCampaignId === campaign._id && isGmMode;
                const campaignActions = buildCampaignActions(campaign);

                return (
                  <SidebarItemWithActions
                    key={campaign._id}
                    actions={campaignActions}
                    contextMenuLabel={t("campaignActions")}
                    className={cn(
                      "rounded-[10px] transition-colors",
                      isSelected ? menuItemSelectedClassName : "hover:bg-white/10",
                    )}>
                    <CampaignMenuButton
                      label={campaign.label}
                      isSelected={isSelected}
                      onSelect={() => void handleCampaignSelect(campaign._id)}
                    />
                  </SidebarItemWithActions>
                );
              })}
              {hasMore && (
                <SidebarLoadMoreButton
                  loading={loadingMore}
                  onLoadMore={() => loadMoreCampaigns()}
                  label={t("loadMoreCampaigns")}
                  ariaLabel={t("loadMoreCampaignsAria")}
                  className="flex w-full cursor-pointer items-center justify-center rounded-[10px] px-3 py-2 text-xs text-white/50 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/50"
                />
              )}
            </div>
          )}

          <DropdownMenuSeparator />

          {/* Keeps the menu open behind the dialog; it closes once the campaign is created. */}
          <DropdownMenuItem
            onSelect={(event) => {
              event.preventDefault();
              setIsCreateCampaignOpen(true);
            }}>
            <PlusCircleIcon
              className="h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            {t("createCampaign")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <CreateCampaignDialog
        open={isCreateCampaignOpen}
        onOpenChange={setIsCreateCampaignOpen}
        onCreated={closeSpaceMenu}
      />

      <EditCampaignDialog
        campaign={campaignToEdit}
        open={!!campaignToEdit}
        onOpenChange={(open) => {
          if (!open) setCampaignToEdit(null);
        }}
        onUpdated={async () => {
          await refreshCampaigns();
          closeSpaceMenu();
        }}
      />

      <ConfirmDialog
        open={!!campaignPendingDelete}
        onOpenChange={(open) => {
          if (!open && !isDeletingCampaign) setCampaignPendingDelete(null);
        }}
        title={t("deleteCampaignDialogTitle")}
        description={t("deleteCampaignDialogDescription")}
        confirmLabel={t("delete")}
        cancelLabel={t("cancel")}
        onConfirm={handleConfirmDeleteCampaign}
        isLoading={isDeletingCampaign}
      />
    </div>
  );
}
