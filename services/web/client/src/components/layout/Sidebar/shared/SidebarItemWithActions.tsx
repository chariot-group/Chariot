"use client";

import * as React from "react";
import { MoreVertical } from "lucide-react";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { SidebarActionItem } from "@/components/layout/Sidebar/shared/sidebarActions.types";
import { SIDEBAR_ACTION_ICONS } from "@/components/layout/Sidebar/shared/sidebarActionIcons";
import { useIsTabletOrMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

export interface SidebarItemWithActionsProps {
  actions: SidebarActionItem[];
  children: React.ReactNode;
  disabled?: boolean;
  contextMenuLabel: string;
  className?: string;
  overflowTriggerClassName?: string;
  menuContentClassName?: string;
  /** Rendered before the trailing overflow control (e.g. primary row actions). */
  trailingBeforeOverflow?: React.ReactNode;
  /** Full item name shown as the first, non-interactive label of the menus (never truncated). */
  menuTitle?: string;
}

/** Long names wrap instead of being cut: the menu title is the touch access to the full name. */
const menuTitleClassName = "text-sm font-bold text-white break-words text-pretty";

function SidebarMenuTitle({ title, variant }: { title: string; variant: "context" | "dropdown" }) {
  if (variant === "context") {
    return (
      <>
        <ContextMenuLabel className={menuTitleClassName}>{title}</ContextMenuLabel>
        <ContextMenuSeparator />
      </>
    );
  }

  return (
    <>
      <DropdownMenuLabel className={menuTitleClassName}>{title}</DropdownMenuLabel>
      <DropdownMenuSeparator />
    </>
  );
}

const defaultOverflowTriggerClassName = "text-white/40 hover:bg-white/20 hover:text-white focus-visible:ring-white/50";

/** Above the sidebar and the GM space dropdown (campaign rows open their own menu inside it). */
const defaultMenuContentClassName = "z-[100] w-56 focus-visible:outline-none";

/**
 * Focus handling of the sidebar menus: a chosen action runs once the menu has closed, and the menu then does not take
 * focus back to the row. Otherwise the closing menu steals focus from the dialog the action opens (e.g. the Duplicate
 * name field, so Enter would no longer create the copy). Closing the menu without an action keeps the default (focus
 * back to the row).
 * @see FR-sidebar-context-actions (Focus after a menu action)
 */
export function createSidebarMenuActionFocus() {
  let pendingAction: (() => void) | null = null;

  return {
    onActionChosen: (action: () => void) => {
      pendingAction = action;
    },
    onCloseAutoFocus: (event: Pick<Event, "preventDefault">) => {
      const action = pendingAction;
      pendingAction = null;
      if (!action) return;
      event.preventDefault();
      action();
    },
  };
}

export function useSidebarMenuActionFocus() {
  const [focus] = React.useState(createSidebarMenuActionFocus);
  return focus;
}

export function SidebarActionLabel({ action }: { action: SidebarActionItem }) {
  const DefaultIcon = SIDEBAR_ACTION_ICONS[action.id];
  const icon = action.icon ?? (DefaultIcon ? <DefaultIcon /> : null);

  return (
    <>
      {icon ? (
        <span
          className="flex shrink-0 items-center"
          aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span className="min-w-0 flex-1 truncate">{action.label}</span>
    </>
  );
}

function SidebarActionMenuItems({
  actions,
  variant,
  onActionChosen,
}: {
  actions: SidebarActionItem[];
  variant: "context" | "dropdown";
  onActionChosen: (action: () => void) => void;
}) {
  if (variant === "context") {
    return actions.map((action) => {
      const item = (
        <ContextMenuItem
          disabled={action.disabled}
          variant={action.variant === "destructive" ? "destructive" : "default"}
          className={cn(action.disabled && action.disabledTooltip && "data-[disabled]:pointer-events-auto")}
          onSelect={(event) => {
            if (action.disabled) {
              event.preventDefault();
              return;
            }
            onActionChosen(action.onSelect);
          }}
          title={action.labelTitle ?? action.label}>
          <SidebarActionLabel action={action} />
        </ContextMenuItem>
      );

      if (action.disabled && action.disabledTooltip) {
        return (
          <Tooltip key={action.id}>
            <TooltipTrigger asChild>
              <div className="w-full">{item}</div>
            </TooltipTrigger>
            <TooltipContent side="left">{action.disabledTooltip}</TooltipContent>
          </Tooltip>
        );
      }

      return <React.Fragment key={action.id}>{item}</React.Fragment>;
    });
  }

  return actions.map((action) => {
    const item = (
      <DropdownMenuItem
        disabled={action.disabled}
        variant={action.variant === "destructive" ? "destructive" : "default"}
        className={cn(action.disabled && action.disabledTooltip && "data-[disabled]:pointer-events-auto")}
        onSelect={(event) => {
          if (action.disabled) {
            event.preventDefault();
            return;
          }
          onActionChosen(action.onSelect);
        }}
        title={action.labelTitle ?? action.label}>
        <SidebarActionLabel action={action} />
      </DropdownMenuItem>
    );

    if (action.disabled && action.disabledTooltip) {
      return (
        <Tooltip key={action.id}>
          <TooltipTrigger asChild>
            <div className="w-full">{item}</div>
          </TooltipTrigger>
          <TooltipContent side="left">{action.disabledTooltip}</TooltipContent>
        </Tooltip>
      );
    }

    return <React.Fragment key={action.id}>{item}</React.Fragment>;
  });
}

function SidebarOverflowDropdown({
  actions,
  contextMenuLabel,
  overflowTriggerClassName,
  menuContentClassName,
  menuTitle,
}: {
  actions: SidebarActionItem[];
  contextMenuLabel: string;
  overflowTriggerClassName?: string;
  menuContentClassName?: string;
  menuTitle?: string;
}) {
  const { onActionChosen, onCloseAutoFocus } = useSidebarMenuActionFocus();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={contextMenuLabel}
          onClick={(event) => event.stopPropagation()}
          onPointerDown={(event) => event.stopPropagation()}
          className={cn(
            "flex shrink-0 cursor-pointer items-center justify-center self-center rounded-[8px] p-1.5 transition-all duration-100",
            "focus-visible:outline-none focus-visible:ring-1",
            overflowTriggerClassName ?? defaultOverflowTriggerClassName,
          )}>
          <MoreVertical
            className="h-4 w-4"
            aria-hidden="true"
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={4}
        className={menuContentClassName ?? defaultMenuContentClassName}
        aria-label={contextMenuLabel}
        onCloseAutoFocus={onCloseAutoFocus}>
        {menuTitle ? (
          <SidebarMenuTitle
            title={menuTitle}
            variant="dropdown"
          />
        ) : null}
        <SidebarActionMenuItems
          actions={actions}
          variant="dropdown"
          onActionChosen={onActionChosen}
        />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function SidebarItemWithActions({
  actions,
  children,
  disabled = false,
  contextMenuLabel,
  className,
  overflowTriggerClassName,
  menuContentClassName,
  trailingBeforeOverflow,
  menuTitle,
}: SidebarItemWithActionsProps) {
  const showOverflowMenu = useIsTabletOrMobile();
  const { onActionChosen, onCloseAutoFocus } = useSidebarMenuActionFocus();
  const hasActions = !disabled && actions.length > 0;

  if (!hasActions) {
    if (trailingBeforeOverflow) {
      return (
        <div className={cn("flex min-w-0 items-center gap-1", className)}>
          <div className="min-w-0 flex-1">{children}</div>
          {trailingBeforeOverflow}
        </div>
      );
    }

    return <div className={className}>{children}</div>;
  }

  if (showOverflowMenu) {
    return (
      <div className={cn("flex min-w-0 items-center gap-1", className)}>
        <div className="min-w-0 flex-1">{children}</div>
        <div className="flex items-center">
          {trailingBeforeOverflow}
          <SidebarOverflowDropdown
            actions={actions}
            contextMenuLabel={contextMenuLabel}
            overflowTriggerClassName={overflowTriggerClassName}
            menuContentClassName={menuContentClassName}
            menuTitle={menuTitle}
          />
        </div>
      </div>
    );
  }

  if (trailingBeforeOverflow) {
    return (
      <div className={cn("flex min-w-0 items-center gap-1", className)}>
        <ContextMenu>
          <ContextMenuTrigger asChild>
            <div className="min-w-0 flex-1">{children}</div>
          </ContextMenuTrigger>
          <ContextMenuContent
            className={menuContentClassName ?? defaultMenuContentClassName}
            aria-label={contextMenuLabel}
            onCloseAutoFocus={onCloseAutoFocus}>
            {menuTitle ? (
              <SidebarMenuTitle
                title={menuTitle}
                variant="context"
              />
            ) : null}
            <SidebarActionMenuItems
              actions={actions}
              variant="context"
              onActionChosen={onActionChosen}
            />
          </ContextMenuContent>
        </ContextMenu>
        {trailingBeforeOverflow}
      </div>
    );
  }

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div className={className}>{children}</div>
      </ContextMenuTrigger>
      <ContextMenuContent
        className={menuContentClassName ?? defaultMenuContentClassName}
        aria-label={contextMenuLabel}
        onCloseAutoFocus={onCloseAutoFocus}>
        {menuTitle ? (
          <SidebarMenuTitle
            title={menuTitle}
            variant="context"
          />
        ) : null}
        <SidebarActionMenuItems
          actions={actions}
          variant="context"
          onActionChosen={onActionChosen}
        />
      </ContextMenuContent>
    </ContextMenu>
  );
}
