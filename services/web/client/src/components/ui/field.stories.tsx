import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

function ProfileForm({ invalid }: { invalid?: boolean }) {
  const t = useTranslations("storybook");
  return (
    <form
      className="max-w-md"
      onSubmit={(event) => event.preventDefault()}>
      <FieldGroup className="gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="first-name">{t("firstName")}</FieldLabel>
            <Input id="first-name" />
          </Field>
          <Field>
            <FieldLabel htmlFor="last-name">{t("lastName")}</FieldLabel>
            <Input id="last-name" />
          </Field>
        </div>
        <Field data-invalid={invalid}>
          <FieldLabel htmlFor="email">{t("email")}</FieldLabel>
          <Input
            id="email"
            type="email"
            aria-invalid={invalid}
            aria-describedby="email-message"
            defaultValue={invalid ? "aragorn@" : undefined}
          />
          {invalid ? (
            <FieldError id="email-message">{t("emailInvalid")}</FieldError>
          ) : (
            <FieldDescription id="email-message">{t("emailHelp")}</FieldDescription>
          )}
        </Field>
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="secondary">
            {t("cancel")}
          </Button>
          <Button type="submit">{t("save")}</Button>
        </div>
      </FieldGroup>
    </form>
  );
}

/**
 * Wrapper of a form text field: `FieldLabel` (the visible name of the field, built on `Label`), the control, then help or error. Reference screen: Profile edit form. Checkbox and switch rows have their own pages.
 */
const meta = { title: "UI/Forms/Field", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Form: Story = { render: () => <ProfileForm /> };
export const WithError: Story = { render: () => <ProfileForm invalid /> };
