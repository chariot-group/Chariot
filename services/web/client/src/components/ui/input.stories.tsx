import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";

import { Search } from "lucide-react";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type DemoProps = { state?: "filled" | "disabled" | "invalid" | "long" };

function Demo({ state }: DemoProps) {
  const t = useTranslations("storybook");
  const value = { filled: t("characterNameValue"), disabled: t("characterNameValue"), invalid: "", long: t("longName") };
  return (
    <Field
      data-invalid={state === "invalid"}
      className="max-w-sm">
      <FieldLabel htmlFor="name">{t("characterName")}</FieldLabel>
      <Input
        id="name"
        placeholder={t("characterNamePlaceholder")}
        defaultValue={state ? value[state] : undefined}
        disabled={state === "disabled"}
        aria-invalid={state === "invalid"}
        aria-describedby={state === "invalid" ? "name-error" : undefined}
      />
      {state === "invalid" ? <FieldError id="name-error">{t("required")}</FieldError> : null}
    </Field>
  );
}

/** Search field of the companions list: leading icon, `type="search"`. */
function SearchDemo() {
  const t = useTranslations("storybook");
  return (
    <div className="relative max-w-sm">
      <Search
        className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
      <Input
        type="search"
        className="pl-9"
        aria-label={t("searchLabel")}
        placeholder={t("search")}
      />
    </div>
  );
}

/**
 * Text field, used inside `Field` with a `FieldLabel` (see Profile edit form). Placeholder is muted, a typed value uses the strong text color.
 */
const meta = { title: "UI/Forms/Input", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Placeholder: Story = { render: () => <Demo /> };
export const Filled: Story = { render: () => <Demo state="filled" /> };
export const Disabled: Story = { render: () => <Demo state="disabled" /> };
export const Invalid: Story = { render: () => <Demo state="invalid" /> };
export const LongContent: Story = { render: () => <Demo state="long" /> };
export const SearchField: Story = { render: () => <SearchDemo /> };
