/** Need (translation key) → catalog pages (`{folder}/{Component}`) that answer it. */
export const NEEDS = {
  foundations: [
    ["color", ["Foundations/Colors"]],
    ["textStyle", ["Foundations/Typography"]],
  ],
  actions: [
    ["action", ["Actions/Button"]],
    ["remove", ["Actions/DeleteIconButton"]],
    ["grouped", ["Actions/ButtonGroup"]],
    ["changing", ["Actions/StableLabel"]],
  ],
  fields: [
    ["text", ["Forms/Input", "Forms/Textarea"]],
    ["number", ["Forms/NumberInput", "Forms/QuickNumberCalculator", "Forms/DiceInput"]],
    ["choice", ["Forms/Select", "Forms/SearchableSelect", "Forms/ComboboxInput", "Forms/Radio"]],
    ["several", ["Forms/MultiSelect", "Forms/TagInput", "Forms/Checkbox"]],
    ["toggle", ["Forms/Switch"]],
    ["code", ["Forms/InputOTP"]],
    ["layout", ["Forms/Field", "Overlays/FieldHelp"]],
  ],
  overlays: [
    ["form", ["Overlays/Dialog"]],
    ["confirm", ["Overlays/ConfirmDialog"]],
    ["panel", ["Overlays/Sheet"]],
    ["menu", ["Overlays/DropdownMenu", "Overlays/ContextMenu"]],
    ["explain", ["Overlays/Tooltip", "Overlays/InfoTooltip", "Overlays/DisabledTrigger", "Overlays/Popover"]],
  ],
  content: [
    ["block", ["Display/Card", "Display/Tabs", "Display/Separator"]],
    ["fold", ["Display/Accordion", "Display/Collapsible"]],
    ["identity", ["Display/Avatar", "Display/Badge", "Display/TruncatedText"]],
    ["loading", ["Display/Skeleton", "Display/Scrollbar"]],
    ["menuApp", ["Layout/Sidebar"]],
  ],
  screens: [
    ["createScreen", ["Templates/FormDialog"]],
    ["result", ["Templates/Toast"]],
    ["empty", ["Templates/EmptyState"]],
    ["pageLoading", ["Templates/PageLoading"]],
    ["filtering", ["Templates/SearchableList"]],
  ],
} as const;
