import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as React from "react";
import { useTranslations } from "next-intl";

import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";

function Demo({ state }: { state?: "filled" | "disabled" | "invalid" | "rows" | "fixed" }) {
  const uid = React.useId();
  const t = useTranslations("storybook");
  return (
    <Field
      data-invalid={state === "invalid"}
      className="max-w-sm">
      <FieldLabel htmlFor={`${uid}description`}>{t("description")}</FieldLabel>
      <Textarea
        id={`${uid}description`}
        rows={state === "rows" ? 5 : undefined}
        className={state === "fixed" ? "min-h-36 resize-none" : undefined}
        placeholder={t("descriptionPlaceholder")}
        defaultValue={state === "filled" || state === "disabled" ? t("longText").repeat(4) : undefined}
        disabled={state === "disabled"}
        aria-invalid={state === "invalid"}
        aria-describedby={state === "invalid" ? `${uid}description-error` : undefined}
      />
      {state === "invalid" ? <FieldError id={`${uid}description-error`}>{t("required")}</FieldError> : null}
    </Field>
  );
}

/**
 * Multi-line text. Enter submits the enclosing form; a modifier + Enter inserts a new line. Grows with its content; give `rows` for a taller start (spell description) or
 * `min-h-36 resize-none` when it fills a panel (inventory).
 */
const meta = { title: "UI/Forms/Textarea", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Placeholder: Story = { render: () => <Demo /> };
export const Filled: Story = { render: () => <Demo state="filled" /> };
export const Disabled: Story = { render: () => <Demo state="disabled" /> };
export const WithRows: Story = { render: () => <Demo state="rows" /> };
export const FixedHeight: Story = { render: () => <Demo state="fixed" /> };
export const Invalid: Story = { render: () => <Demo state="invalid" /> };
