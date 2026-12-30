import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/**
 * Unified button system (FR-frontend-button-system):
 * - `primary`: white fill, dark text, hover slightly darker (inverted in the light theme: ink fill, white text)
 * - `accent` + `tone`: colored fill with `on-accent` text (dark: black, white on the violet; light: white on every tone)
 * - `secondary`: dark fill, light text, hover lighter
 * - utilities: `ghost`, `link`, `destructive`
 * Each hover has a `disabled:hover:` reset so a disabled button never reacts to the pointer.
 */
const buttonVariantsBase = cva(
  "inline-flex max-w-full shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-[13px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 aria-invalid:border-destructive aria-invalid:ring-destructive/40",
  {
    variants: {
      variant: {
        primary: "border border-frame bg-white text-on-white hover:bg-primary-button-hover disabled:hover:bg-white",
        accent: "",
        secondary:
          "border border-input bg-gray-middle-light text-white hover:bg-gray disabled:hover:bg-gray-middle-light",
        destructive: "bg-destructive-fill text-on-destructive hover:bg-destructive-fill-hover disabled:hover:bg-destructive-fill",
        /** Small dismiss cross set inside another control: red only on hover. */
        "destructive-quiet": "text-inherit/70 hover:bg-red/15 hover:text-red disabled:hover:bg-transparent disabled:hover:text-inherit/70",
        /** Icon button laid over an image: stays white in both themes. */
        overlay: "text-static-white hover:bg-static-white/20 hover:text-static-white",
        ghost: "hover:bg-white/10 hover:text-white disabled:hover:bg-transparent disabled:hover:text-inherit",
        link: "underline-offset-4 hover:text-primary-light hover:underline disabled:hover:text-inherit disabled:hover:no-underline",
      },
      tone: {
        violet: "",
        blue: "",
        red: "",
        pink: "",
        yellow: "",
        green: "",
      },
      size: {
        lg: "h-12 gap-3 rounded-[15px] px-6 text-lg has-[>svg]:px-5 [&_svg:not([class*='size-'])]:size-6",
        default: "h-9 px-4 text-sm has-[>svg]:px-3",
        sm: "h-8 gap-1.5 px-3 text-sm has-[>svg]:px-2.5",
        icon: "size-9",
        "icon-sm": "size-8",
        "icon-lg": "size-12 rounded-[15px] [&_svg:not([class*='size-'])]:size-6",
        /** Grows with a label that wraps. */
        multiline: "h-auto min-h-11 whitespace-normal px-4 py-2.5 text-sm",
      },
      shape: {
        default: "",
        pill: "rounded-full",
      },
      align: {
        center: "justify-center text-center",
        start: "justify-start text-left",
      },
    },
    compoundVariants: [
      {
        variant: "accent",
        tone: "violet",
        class: "bg-primary text-primary-foreground hover:bg-primary-hover disabled:hover:bg-primary",
      },
      {
        variant: "accent",
        tone: "blue",
        class: "bg-blue text-on-accent hover:bg-blue-hover disabled:hover:bg-blue",
      },
      {
        variant: "accent",
        tone: "red",
        class: "bg-red text-on-accent hover:bg-red-hover disabled:hover:bg-red",
      },
      {
        variant: "accent",
        tone: "pink",
        class: "bg-pink text-on-accent hover:bg-pink-hover disabled:hover:bg-pink",
      },
      {
        variant: "accent",
        tone: "yellow",
        class: "bg-yellow text-on-accent hover:bg-yellow-hover disabled:hover:bg-yellow",
      },
      {
        variant: "accent",
        tone: "green",
        class: "bg-green text-on-accent hover:bg-green-hover disabled:hover:bg-green",
      },
    ],
    defaultVariants: {
      variant: "accent",
      tone: "violet",
      size: "default",
      align: "center",
    },
  },
);

/** Merged classes, so a size radius (`lg`) or a consumer class always wins over the base one. */
const buttonVariants = (props?: Parameters<typeof buttonVariantsBase>[0]) => cn(buttonVariantsBase(props));

/**
 * Pressed state of an on/off filter toggle (`variant="secondary"` + `aria-pressed`):
 * neutral selection gray, never a violet fill (FR-frontend-button-system, design.md 5.1).
 */
const toggleButtonPressedClassName = "border-frame bg-white/15 font-semibold text-white hover:bg-white/15";

/**
 * Confirmed state of a copy button (`variant="secondary"`, disabled while confirming):
 * keeps the secondary look (white text and icon) at full opacity, with no hover change (FR-frontend-button-system).
 * Pair the label with `StableLabel` so the button keeps its width.
 */
const copySuccessButtonClassName = "disabled:cursor-default disabled:opacity-100";

type ButtonVariantProps = VariantProps<typeof buttonVariantsBase>;
type ButtonTone = NonNullable<ButtonVariantProps["tone"]>;
type ButtonVariant = NonNullable<ButtonVariantProps["variant"]>;

/**
 * Wraps each run of text in a `truncate` span so a long label ends with an ellipsis instead of being cut
 * (a flex container cannot ellipsize its own text). Icons and elements are left as they are.
 */
function truncateTextRuns(children: React.ReactNode): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let run = "";
  const flush = () => {
    if (run.trim()) {
      nodes.push(
        <span
          key={`text-${nodes.length}`}
          className="truncate">
          {run}
        </span>,
      );
    }
    run = "";
  };

  for (const child of React.Children.toArray(children)) {
    if (typeof child === "string" || typeof child === "number") {
      run += child;
      continue;
    }
    flush();
    nodes.push(child);
  }
  flush();
  return nodes;
}

function Button({
  className,
  variant = "accent",
  tone = "violet",
  size = "default",
  shape,
  align = "center",
  asChild = false,
  children,
  ...props
}: React.ComponentProps<"button"> &
  ButtonVariantProps & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot : "button";
  const classes = buttonVariants({ variant, tone, size, shape, align, className });
  // A consumer asking for several lines (`whitespace-normal`) keeps them: `truncate` would force one line.
  const keepsChildren = asChild || /(?:^|\s)whitespace-normal(?:\s|$)/.test(classes);

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-tone={variant === "accent" ? tone : undefined}
      data-size={size}
      className={classes}
      {...props}>
      {keepsChildren ? children : truncateTextRuns(children)}
    </Comp>
  );
}

export {
  Button,
  buttonVariants,
  copySuccessButtonClassName,
  toggleButtonPressedClassName,
  type ButtonTone,
  type ButtonVariant,
};
