import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";

import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";

function Demo({ state }: { state?: "filled" | "disabled" | "invalid" }) {
  const t = useTranslations("storybook");
  return (
    <Field
      data-invalid={state === "invalid"}
      className="max-w-sm">
      <FieldLabel htmlFor="description">{t("description")}</FieldLabel>
      <Textarea
        id="description"
        placeholder={t("descriptionPlaceholder")}
        defaultValue={state === "filled" || state === "disabled" ? t("longText").repeat(4) : undefined}
        disabled={state === "disabled"}
        aria-invalid={state === "invalid"}
      />
      {state === "invalid" ? <FieldError>{t("required")}</FieldError> : null}
    </Field>
  );
}

/**
 * Multi-line text. Enter submits the enclosing form; a modifier + Enter inserts a new line. Grows with its content.
 */
const meta = { title: "UI/Forms/Textarea", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Placeholder: Story = { render: () => <Demo /> };
export const Filled: Story = { render: () => <Demo state="filled" /> };
export const Disabled: Story = { render: () => <Demo state="disabled" /> };
export const Invalid: Story = { render: () => <Demo state="invalid" /> };
