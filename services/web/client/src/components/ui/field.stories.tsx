import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as React from "react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

function ProfileForm({ invalid }: { invalid?: boolean }) {
  const uid = React.useId();
  const t = useTranslations("storybook");
  return (
    <form
      className="max-w-md"
      onSubmit={(event) => event.preventDefault()}>
      <FieldGroup className="gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor={`${uid}first-name`}>{t("firstName")}</FieldLabel>
            <Input id={`${uid}first-name`} />
          </Field>
          <Field>
            <FieldLabel htmlFor={`${uid}last-name`}>{t("lastName")}</FieldLabel>
            <Input id={`${uid}last-name`} />
          </Field>
        </div>
        <Field data-invalid={invalid}>
          <FieldLabel htmlFor={`${uid}email`}>{t("email")}</FieldLabel>
          <Input
            id={`${uid}email`}
            type="email"
            aria-invalid={invalid}
            aria-describedby={`${uid}email-message`}
            defaultValue={invalid ? "aragorn@" : undefined}
          />
          {invalid ? (
            <FieldError id={`${uid}email-message`}>{t("emailInvalid")}</FieldError>
          ) : (
            <p
              id={`${uid}email-message`}
              className="text-xs text-muted-foreground">
              {t("emailHelp")}
            </p>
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
 * Wrapper of a form text field: `FieldLabel` (the visible name of the field, built on `Label`), the control, then a hint (`text-xs text-muted-foreground`) or `FieldError`, linked with `aria-describedby`. Reference screen: Profile edit form. Checkbox and switch rows have their own pages.
 */
const meta = { title: "UI/Forms/Field", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Form: Story = { render: () => <ProfileForm /> };
export const WithError: Story = { render: () => <ProfileForm invalid /> };
