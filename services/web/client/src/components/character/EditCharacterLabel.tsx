import { useTranslations } from "next-intl";

/**
 * Label of the sheet footer edit button: « Modifier » below `sm`, « Modifier le personnage » above. The button keeps
 * the full label as its accessible name (`aria-label`).
 * @see FR-frontend-button-system (Character sheet footer)
 */
export default function EditCharacterLabel() {
  const t = useTranslations("characterDetail");
  return (
    <>
      <span className="truncate sm:hidden">{t("editCharacterShort")}</span>
      <span className="hidden truncate sm:inline">{t("editCharacter")}</span>
    </>
  );
}
