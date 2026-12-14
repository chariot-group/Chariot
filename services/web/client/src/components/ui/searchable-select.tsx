"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { ChevronDown } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useDialogPortalContainer } from "@/components/ui/dialog-portal-container";
import { getComboboxSuggestionsStyle } from "@/utils/combobox-suggestions.utils";
import { cn } from "@/lib/utils";
import { menuItemClassName, menuItemSelectedClassName, menuSurfaceClassName } from "@/components/ui/menu-styles";

export type SearchableSelectOption = {
  label: string;
  value: string;
  description?: React.ReactNode;
  inputLabel?: string;
};

interface SearchableSelectProps {
  value: string | null;
  onChange: (value: string) => void;
  options: SearchableSelectOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  id?: string;
  "aria-labelledby"?: string;
  className?: string;
  /**
   * Render the open list in a portal (the enclosing dialog, else the body), positioned over the content: opening it
   * never changes the height or the scroll of a scrollable parent. @see FR-group-npc-encounter-builder
   */
  floating?: boolean;
  /**
   * Closed, always show a select-like trigger (placeholder when empty, chevron), like the app `Select`; the search field
   * only appears once the list is open. @see FR-group-npc-encounter-builder
   */
  selectTrigger?: boolean;
}

export function SearchableSelect({
  value,
  onChange,
  options,
  placeholder,
  searchPlaceholder,
  emptyText,
  disabled,
  id,
  "aria-labelledby": ariaLabelledBy,
  className,
  floating = false,
  selectTrigger = false,
}: SearchableSelectProps) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const containerRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const shouldOpenOnFocusRef = React.useRef(false);
  const listboxId = React.useId();
  const listRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const focusTrigger = () => {
    if (selectTrigger) requestAnimationFrame(() => triggerRef.current?.focus());
  };
  const dialogPortalContainer = useDialogPortalContainer();
  const [floatingStyle, setFloatingStyle] = React.useState<React.CSSProperties>({});

  const selectedOption = React.useMemo(() => options.find((option) => option.value === value), [options, value]);

  const filteredOptions = React.useMemo(() => {
    const normalizedSearch = query.trim().toLowerCase();
    if (!normalizedSearch) {
      return options;
    }

    return options.filter((option) => option.label.toLowerCase().includes(normalizedSearch));
  }, [options, query]);

  const syncQueryWithSelection = React.useCallback(() => {
    setQuery(selectedOption?.inputLabel ?? selectedOption?.label ?? "");
  }, [selectedOption?.inputLabel, selectedOption?.label]);

  React.useEffect(() => {
    if (!open) {
      syncQueryWithSelection();
    }
  }, [open, syncQueryWithSelection, value]);

  const updateOpenState = React.useCallback(
    (nextQuery: string) => {
      const normalizedQuery = nextQuery.trim().toLowerCase();
      const nextFilteredOptions =
        normalizedQuery.length === 0
          ? options
          : options.filter((option) => option.label.toLowerCase().includes(normalizedQuery));

      setOpen(nextFilteredOptions.length > 0 || normalizedQuery.length > 0);
    },
    [options],
  );

  const handleQueryChange = (nextQuery: string) => {
    setQuery(nextQuery);
    updateOpenState(nextQuery);
  };

  const selectOption = (nextValue: string) => {
    onChange(nextValue);
    const option = options.find((item) => item.value === nextValue);
    setQuery(option?.inputLabel ?? option?.label ?? "");
    setOpen(false);
    focusTrigger();
  };

  const handleFocus = () => {
    if (shouldOpenOnFocusRef.current) {
      updateOpenState(query);
    }

    shouldOpenOnFocusRef.current = false;
  };

  const handleBlur = (event: React.FocusEvent<HTMLInputElement>) => {
    const relatedTarget = event.relatedTarget as Node | null;
    if (relatedTarget && (containerRef.current?.contains(relatedTarget) || listRef.current?.contains(relatedTarget))) {
      return;
    }

    // Label clicks with htmlFor re-focus the input after blur — defer close so
    // the browser has time to move focus before we check.
    setTimeout(() => {
      if (document.activeElement === inputRef.current) return;
      setOpen(false);
      syncQueryWithSelection();
    }, 0);
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" && filteredOptions.length > 0) {
      event.preventDefault();
      event.stopPropagation();
      selectOption(filteredOptions[0].value);
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      syncQueryWithSelection();
      focusTrigger();
    }
  };

  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Floating list: fixed coordinates of the field, made relative to the dialog when portalled into it (a transformed
  // dialog is the containing block of its fixed children).
  React.useLayoutEffect(() => {
    if (!floating || !open) return;
    const update = () => {
      const field = containerRef.current;
      if (!field) return;
      const style = getComboboxSuggestionsStyle(field.getBoundingClientRect(), window.innerHeight);
      if (dialogPortalContainer) {
        const box = dialogPortalContainer.getBoundingClientRect();
        const top = typeof style.top === "number" ? style.top - box.top : "auto";
        const bottom = typeof style.bottom === "number" ? style.bottom - (window.innerHeight - box.bottom) : "auto";
        const left = typeof style.left === "number" ? style.left - box.left : 0;
        setFloatingStyle({ ...style, position: "absolute", top, bottom, left });
      } else {
        setFloatingStyle(style);
      }
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [floating, open, dialogPortalContainer, filteredOptions.length]);

  const handleSelectedButtonClick = () => {
    setQuery("");
    setOpen(true);
    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  };

  const renderList = (list: React.ReactElement) =>
    floating && typeof document !== "undefined" ? createPortal(list, dialogPortalContainer ?? document.body) : list;

  return (
    <div
      ref={containerRef}
      className={cn("relative w-full", className)}>
      {(selectedOption || selectTrigger) && !open ? (
        <button
          ref={triggerRef}
          type="button"
          aria-haspopup={selectTrigger ? "listbox" : undefined}
          id={id}
          aria-labelledby={ariaLabelledBy}
          disabled={disabled}
          onClick={handleSelectedButtonClick}
          className={cn(
            "flex w-full cursor-pointer items-center justify-between gap-2 rounded-[15px] bg-gray-middle-light px-3 py-2 text-left text-sm shadow-xs transition-colors",
            selectTrigger && "h-9",
            "hover:bg-gray-middle-light/80 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/50",
            disabled && "cursor-not-allowed opacity-50",
          )}>
          {selectedOption ? (
            <span className="truncate">{selectedOption.inputLabel ?? selectedOption.label}</span>
          ) : (
            <span className="truncate text-muted-foreground">{placeholder}</span>
          )}
          <span className="flex shrink-0 items-center gap-2">
            {selectedOption?.description ? (
              <span className="rounded-[8px] bg-white/10 px-1.5 py-0.5 text-xs text-white/60">
                {selectedOption.description}
              </span>
            ) : null}
            {selectTrigger ? (
              <ChevronDown
                className="size-4 text-white opacity-50"
                aria-hidden="true"
              />
            ) : null}
          </span>
        </button>
      ) : (
        <div
          className={cn(
            "flex w-full items-center gap-2 rounded-[15px] bg-gray-middle-light px-3 py-2 shadow-xs",
            selectTrigger && "h-9",
          )}>
          <Input
            ref={inputRef}
            id={id}
            value={query}
            onChange={(event) => handleQueryChange(event.target.value)}
            onPointerDown={() => {
              shouldOpenOnFocusRef.current = true;
            }}
            onFocus={handleFocus}
            onBlur={handleBlur}
            onKeyDown={handleInputKeyDown}
            disabled={disabled}
            role="combobox"
            aria-expanded={open}
            aria-controls={listboxId}
            aria-labelledby={ariaLabelledBy}
            aria-autocomplete="list"
            placeholder={searchPlaceholder ?? placeholder}
            className="h-auto rounded-none bg-transparent px-0 py-0 text-sm shadow-none focus-visible:border-none focus-visible:ring-none"
          />
        </div>
      )}

      {open &&
        renderList(
          <div
            ref={listRef}
            id={listboxId}
            role="listbox"
            aria-label={placeholder}
            style={floating ? floatingStyle : undefined}
            className={cn(
              menuSurfaceClassName,
              floating ? "z-100 flex flex-col" : "absolute top-[calc(100%+0.25rem)] z-50 w-full",
            )}
            onPointerDown={(event) => {
              event.preventDefault();
            }}>
            <div
              className={cn("space-y-0.5 overflow-y-auto", floating ? "min-h-0" : "max-h-60")}
              onKeyDown={(event) => event.stopPropagation()}>
              {filteredOptions.length === 0 ? (
                <p className="px-3 py-2 text-sm text-muted-foreground">{emptyText}</p>
              ) : (
                filteredOptions.map((option) => {
                  const isSelected = option.value === value;

                  return (
                    <div
                      key={option.value}
                      role="option"
                      aria-selected={isSelected}
                      tabIndex={0}
                      onPointerDown={(event) => {
                        event.preventDefault();
                        selectOption(option.value);
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          selectOption(option.value);
                        }
                      }}
                      className={cn(
                        menuItemClassName,
                        "justify-between focus-visible:bg-white/10",
                        isSelected && menuItemSelectedClassName,
                      )}>
                      <span className="truncate">{option.label}</span>
                      {option.description ? (
                        <span
                          className={cn("shrink-0 rounded-[8px] px-1.5 py-0.5 text-xs", "bg-white/10 text-white/60")}>
                          {option.description}
                        </span>
                      ) : null}
                    </div>
                  );
                })
              )}
            </div>
          </div>,
        )}
    </div>
  );
}
