"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export type MultiSelectOption = {
  label: string;
  value: string;
  description?: React.ReactNode;
};

interface MultiSelectProps {
  value: string[];
  onChange: (value: string[]) => void;
  options: MultiSelectOption[];
  /** Trigger text when nothing is selected; also the accessible name of the trigger. */
  placeholder?: string;
  emptyText?: string;
  selectAllLabel?: string;
  className?: string;
  disabledValues?: string[];
  /** Shown under an option that cannot be changed (e.g. mandatory group). */
  disabledTooltip?: string;
}

/** Trigger summary: selected labels in option order, or `null` when nothing is selected. */
export function multiSelectSummary(options: MultiSelectOption[], value: string[]): string | null {
  const selected = new Set(value);
  const labels = options.filter((option) => selected.has(option.value)).map((option) => option.label);
  return labels.length > 0 ? labels.join(", ") : null;
}

/**
 * Next value of « select all »: selects every enabled option, or clears every enabled option when all are already
 * selected. Disabled options keep their state.
 */
export function toggleAllMultiSelectValues(
  options: MultiSelectOption[],
  value: string[],
  disabledValues: string[] = [],
): string[] {
  const disabled = new Set(disabledValues);
  const enabledValues = options.map((option) => option.value).filter((optionValue) => !disabled.has(optionValue));
  const selected = new Set(value);
  const allSelected = enabledValues.every((optionValue) => selected.has(optionValue));

  if (allSelected) {
    const enabled = new Set(enabledValues);
    return value.filter((currentValue) => !enabled.has(currentValue));
  }

  return [...value, ...enabledValues.filter((optionValue) => !selected.has(optionValue))];
}

/**
 * Multiple choice with a select-like trigger (chevron, selected labels) and a checkbox list: no text field, so opening
 * it never brings up the mobile keyboard. @see FR-combat-initiative-tracker (Battle Configuration)
 */
export function MultiSelect({
  value,
  onChange,
  options,
  placeholder,
  emptyText,
  selectAllLabel,
  className,
  disabledValues,
  disabledTooltip,
}: MultiSelectProps) {
  const t = useTranslations("multiSelect");
  const disabledSet = React.useMemo(() => new Set(disabledValues ?? []), [disabledValues]);
  const selectedValues = React.useMemo(() => new Set(value), [value]);
  const summary = multiSelectSummary(options, value);
  const triggerLabel = placeholder ?? t("placeholder");

  const enabledOptions = options.filter((option) => !disabledSet.has(option.value));
  const allEnabledSelected =
    enabledOptions.length > 0 && enabledOptions.every((option) => selectedValues.has(option.value));

  const toggleValue = (nextValue: string) => {
    onChange(
      selectedValues.has(nextValue)
        ? value.filter((currentValue) => currentValue !== nextValue)
        : [...value, nextValue],
    );
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        type="button"
        aria-label={summary ? `${triggerLabel} : ${summary}` : triggerLabel}
        className={cn(
          "flex h-9 w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-[15px] bg-gray-middle-light px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
          className,
        )}>
        <span className={cn("min-w-0 truncate text-left", !summary && "text-muted-foreground")}>
          {summary ?? triggerLabel}
        </span>
        <ChevronDown
          className="size-4 shrink-0 text-white opacity-50"
          aria-hidden="true"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="w-[var(--radix-dropdown-menu-trigger-width)] min-w-48 p-0">
        <div className="max-h-60 overflow-y-auto p-1.5">
          {options.length === 0 ? (
            <p className="px-3 py-2 text-sm text-muted-foreground">{emptyText ?? t("emptyText")}</p>
          ) : (
            <>
              {selectAllLabel && enabledOptions.length > 0 ? (
                <>
                  <DropdownMenuCheckboxItem
                    className="font-medium"
                    checked={allEnabledSelected}
                    onCheckedChange={() => onChange(toggleAllMultiSelectValues(options, value, disabledValues))}
                    onSelect={(event) => event.preventDefault()}>
                    {selectAllLabel}
                  </DropdownMenuCheckboxItem>
                  <DropdownMenuSeparator />
                </>
              ) : null}
              {options.map((option) => {
                const isDisabled = disabledSet.has(option.value);
                const description = isDisabled && disabledTooltip ? disabledTooltip : option.description;

                return (
                  <DropdownMenuCheckboxItem
                    key={option.value}
                    checked={selectedValues.has(option.value)}
                    disabled={isDisabled}
                    onCheckedChange={() => toggleValue(option.value)}
                    onSelect={(event) => event.preventDefault()}>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{option.label}</span>
                      {description ? (
                        <span className="mt-0.5 block text-xs text-foreground/60">{description}</span>
                      ) : null}
                    </span>
                  </DropdownMenuCheckboxItem>
                );
              })}
            </>
          )}
        </div>
        {value.length > 0 ? (
          <p
            className="border-t border-white/10 px-3 py-2 text-xs text-muted-foreground"
            aria-live="polite">
            {t("selectedCount", { count: value.length })}
          </p>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
