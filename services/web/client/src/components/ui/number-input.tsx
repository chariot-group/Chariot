"use client";

import * as React from "react";
import { ChevronDownIcon, ChevronUpIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

export interface NumberInputProps extends Omit<React.ComponentProps<"input">, "type"> {
  /** Leading element inside the field (icon). Decorative: give it `aria-hidden` / `alt=""`. */
  startAdornment?: React.ReactNode;
  /** Trailing element inside the field, before the stepper (unit such as `m` / `ft`). */
  endAdornment?: React.ReactNode;
  /** Classes of the native `<input>`. `className` styles the whole field (size, background, radius). */
  inputClassName?: string;
  /**
   * Accept digits only: a typed, pasted or dropped letter, sign, decimal separator or exponent (`e`) is ignored and
   * the value is kept. Arrows, deletion, Tab and shortcuts (Ctrl/Cmd+C, V, A…) work unchanged. With `min` and `max`,
   * a value that no further digit can bring into the range is ignored too (`canReachRange`).
   */
  digitsOnly?: boolean;
}

/** Whether a key press would type a character other than a digit (named keys and shortcuts are let through). */
export function isNonDigitKey(event: Pick<KeyboardEvent, "key" | "ctrlKey" | "metaKey" | "altKey">): boolean {
  if (event.ctrlKey || event.metaKey || event.altKey) return false;
  return event.key.length === 1 && !/^[0-9]$/.test(event.key);
}

/**
 * Whether a text of digits is, or can still become by typing more digits, an integer within `[min, max]`: « 1 » can
 * become « 15 » in 3–18, « 2 » (20+), « 19 » or « 05 » cannot. An empty text is allowed (the field is being cleared).
 * @see FR-ruleset-character-builder — Web builder UI (abilityAllocation, Dice roll: impossible values)
 */
export function canReachRange(text: string, min?: number | null, max?: number | null): boolean {
  if (text === "") return true;
  if (!/^[0-9]+$/.test(text) || (text.length > 1 && text.startsWith("0"))) return false;
  const value = Number(text);
  const low = min ?? Number.NEGATIVE_INFINITY;
  const high = max ?? Number.POSITIVE_INFINITY;
  if (!Number.isFinite(high)) return value >= low || value > 0;
  // Every number starting with `text` and `extra` more digits lies in [value·10^extra, (value+1)·10^extra − 1].
  const maxExtra = value === 0 ? 0 : Math.max(0, String(Math.trunc(high)).length - text.length);
  for (let extra = 0; extra <= maxExtra; extra += 1) {
    const from = value * 10 ** extra;
    const to = (value + 1) * 10 ** extra - 1;
    if (from <= high && to >= low) return true;
  }
  return false;
}

/** Whether a pasted or dropped text is made of digits only. */
export function isDigitsText(text: string): boolean {
  return /^[0-9]+$/.test(text.trim());
}

function parseNumberAttribute(value: string): number | null {
  if (value.trim() === "") return null;

  const parsedValue = Number(value);
  return Number.isFinite(parsedValue) ? parsedValue : null;
}

/** Next value of a stepper click, honoring `step`, `min`, `max` and the decimal precision in use. */
export function computeSteppedValue(
  input: Pick<HTMLInputElement, "value" | "step" | "min" | "max">,
  direction: "up" | "down",
): string {
  const step = Number(input.step);
  const fallbackStep = Number.isFinite(step) && step > 0 ? step : 1;
  const currentValue = Number(input.value);
  const min = parseNumberAttribute(input.min);
  const max = parseNumberAttribute(input.max);
  const fallbackBase = Number.isFinite(currentValue) ? currentValue : 0;
  const nextValue = direction === "up" ? fallbackBase + fallbackStep : fallbackBase - fallbackStep;
  const clampedValue = Math.min(max ?? Number.POSITIVE_INFINITY, Math.max(min ?? Number.NEGATIVE_INFINITY, nextValue));
  const decimalPrecision = Math.min(
    10,
    Math.max(input.value.split(".")[1]?.length ?? 0, input.step.split(".")[1]?.length ?? 0),
  );

  return String(Number(clampedValue.toFixed(decimalPrecision)));
}

/**
 * Field frame shared by inputs with adornments: background, radius, and the focus/invalid frame
 * drawn around the whole field (adornments included), not only the native input.
 */
export const inputFrameClassName = cn(
  "flex h-9 w-full min-w-0 items-center gap-1.5 overflow-hidden rounded-[15px] bg-gray-middle-light px-3 text-base shadow-xs transition-[color,box-shadow] md:text-sm",
  "focus-within:border has-[input[aria-invalid=true]]:border has-[input[aria-invalid=true]]:border-destructive",
  "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50",
);

/** Native input living inside `inputFrameClassName` (the frame owns background and focus). */
export const framedInputClassName =
  "text-white placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground h-full w-full min-w-0 flex-1 bg-transparent p-0 outline-none [text-align:inherit] disabled:pointer-events-none disabled:cursor-not-allowed";

const stepperButtonClassName =
  "flex flex-1 cursor-pointer items-center justify-center text-muted-foreground transition-colors hover:bg-white/5 hover:text-white disabled:cursor-not-allowed disabled:opacity-30";

/**
 * Numeric field of the app: optional icon and unit, custom stepper, and one focus/invalid frame
 * around the whole field (icon + input + unit + stepper).
 */
function NumberInput({
  className,
  inputClassName,
  startAdornment,
  endAdornment,
  ref: externalRef,
  disabled,
  digitsOnly,
  onChange,
  onKeyDown,
  onPaste,
  onDrop,
  ...props
}: NumberInputProps) {
  const t = useTranslations("ui");
  const innerRef = React.useRef<HTMLInputElement>(null);
  // Last value let through by `digitsOnly`, restored when an impossible one is typed (uncontrolled use).
  const acceptedRef = React.useRef(String(props.value ?? props.defaultValue ?? ""));

  const mergedRef = (node: HTMLInputElement | null) => {
    innerRef.current = node;
    if (typeof externalRef === "function") externalRef(node);
    else if (externalRef != null) {
      (externalRef as React.MutableRefObject<HTMLInputElement | null>).current = node;
    }
  };

  const handleStep = (direction: "up" | "down") => {
    const input = innerRef.current;
    if (!input || disabled) return;

    const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;
    nativeInputValueSetter?.call(input, computeSteppedValue(input, direction));
    input.dispatchEvent(new Event("input", { bubbles: true }));
  };

  return (
    <div
      data-slot="number-input"
      data-disabled={disabled || undefined}
      className={cn(
        inputFrameClassName,
        className,
        // The stepper always sits flush against the right edge
        "pr-0",
      )}>
      {startAdornment ? (
        <span
          data-slot="number-input-start"
          className="flex shrink-0 items-center text-muted-foreground">
          {startAdornment}
        </span>
      ) : null}
      <input
        type="number"
        ref={mergedRef}
        data-slot="input"
        disabled={disabled}
        onChange={(event) => {
          if (digitsOnly) {
            const text = event.target.value;
            if (
              !canReachRange(
                text,
                parseNumberAttribute(String(props.min ?? "")),
                parseNumberAttribute(String(props.max ?? "")),
              )
            ) {
              // Controlled inputs are reset by React; an uncontrolled one gets its last accepted value back.
              if (props.value === undefined) event.target.value = acceptedRef.current;
              return;
            }
            acceptedRef.current = text;
          }
          onChange?.(event);
        }}
        onKeyDown={(event) => {
          if (digitsOnly && isNonDigitKey(event)) event.preventDefault();
          onKeyDown?.(event);
        }}
        onPaste={(event) => {
          if (digitsOnly && !isDigitsText(event.clipboardData.getData("text"))) event.preventDefault();
          onPaste?.(event);
        }}
        onDrop={(event) => {
          if (digitsOnly && !isDigitsText(event.dataTransfer.getData("text"))) event.preventDefault();
          onDrop?.(event);
        }}
        className={cn(
          framedInputClassName,
          "[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
          inputClassName,
        )}
        {...props}
      />
      {endAdornment ? (
        <span
          data-slot="number-input-end"
          className="shrink-0 text-xs text-muted-foreground">
          {endAdornment}
        </span>
      ) : null}
      <div
        data-slot="number-input-stepper"
        className="flex h-full w-7 shrink-0 flex-col self-stretch">
        <button
          type="button"
          aria-label={t("increment")}
          tabIndex={-1}
          disabled={!!disabled}
          onMouseDown={(e) => {
            e.preventDefault();
            handleStep("up");
          }}
          className={stepperButtonClassName}>
          <ChevronUpIcon className="size-3" />
        </button>
        <button
          type="button"
          aria-label={t("decrement")}
          tabIndex={-1}
          disabled={!!disabled}
          onMouseDown={(e) => {
            e.preventDefault();
            handleStep("down");
          }}
          className={stepperButtonClassName}>
          <ChevronDownIcon className="size-3" />
        </button>
      </div>
    </div>
  );
}

export { NumberInput };
