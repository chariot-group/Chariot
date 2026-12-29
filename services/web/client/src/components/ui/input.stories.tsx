import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as React from "react";
import { useTranslations } from "next-intl";

import { Eye, EyeOff } from "lucide-react";
import { CompanionsSearchField } from "@/components/character/tabContents/companions/view/CompanionsSearchField";
import { NameLabelField } from "@/components/dialogs/NameLabelField";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type DemoProps = { state?: "filled" | "disabled" | "invalid" | "long" };

function Demo({ state }: DemoProps) {
  const uid = React.useId();
  const t = useTranslations("storybook");
  const value = { filled: t("characterNameValue"), disabled: t("characterNameValue"), invalid: "", long: t("longName") };
  return (
    <Field
      data-invalid={state === "invalid"}
      className="max-w-sm">
      <FieldLabel htmlFor={`${uid}name`}>{t("characterName")}</FieldLabel>
      <Input
        id={`${uid}name`}
        placeholder={t("characterNamePlaceholder")}
        defaultValue={state ? value[state] : undefined}
        disabled={state === "disabled"}
        aria-invalid={state === "invalid"}
        aria-describedby={state === "invalid" ? `${uid}name-error` : undefined}
      />
      {state === "invalid" ? <FieldError id={`${uid}name-error`}>{t("required")}</FieldError> : null}
    </Field>
  );
}

/** The app's search field: leading icon, clear button, Escape clears. */
function SearchDemo() {
  const [value, setValue] = React.useState("");
  return (
    <div className="max-w-sm">
      <CompanionsSearchField
        value={value}
        onChange={setValue}
        resultCount={3}
      />
    </div>
  );
}

/** Group and campaign names: `NameLabelField`, counter and length error. */
function CounterDemo({ initial }: { initial: "characterNameValue" | "longName" }) {
  const uid = React.useId();
  const t = useTranslations("storybook");
  const [value, setValue] = React.useState(() => t(initial));
  return (
    <div className="max-w-sm">
      <NameLabelField
        id={`${uid}group-name`}
        label={t("groupName")}
        value={value}
        onChange={setValue}
      />
    </div>
  );
}

/** Password with its show / hide button (profile). */
function PasswordDemo() {
  const uid = React.useId();
  const t = useTranslations("storybook");
  const [shown, setShown] = React.useState(false);
  const Icon = shown ? EyeOff : Eye;
  return (
    <Field className="max-w-sm">
      <FieldLabel htmlFor={`${uid}password`}>{t("password")}</FieldLabel>
      <div className="relative">
        <Input
          id={`${uid}password`}
          type={shown ? "text" : "password"}
          defaultValue="storybook"
          autoComplete="off"
          className="pr-10"
        />
        <button
          type="button"
          onClick={() => setShown(!shown)}
          aria-label={t("showPassword")}
          aria-pressed={shown}
          aria-controls={`${uid}password`}
          className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer rounded-sm hover:text-foreground">
          <Icon
            className="size-5"
            aria-hidden="true"
          />
        </button>
      </div>
    </Field>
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
export const Password: Story = { render: () => <PasswordDemo /> };
export const WithCounter: Story = { render: () => <CounterDemo initial="characterNameValue" /> };
export const TooLong: Story = { render: () => <CounterDemo initial="longName" /> };
export const SearchField: Story = { render: () => <SearchDemo /> };
