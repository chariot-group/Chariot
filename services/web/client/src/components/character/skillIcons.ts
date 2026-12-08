import {
  Brain,
  Church,
  CircleQuestionMark,
  CrossIcon,
  Drama,
  Eye,
  Footprints,
  LockKeyhole,
  MessageSquare,
  MicVocal,
  Notebook,
  PawPrint,
  Sparkles,
  Sprout,
  TreePine,
  User2Icon,
  VenetianMask,
  type LucideIcon,
} from "lucide-react";

/**
 * Icon of each skill on the character sheet (General tab), keyed by the sheet skill key (`stats.masteries.<key>`).
 * @see FR-character-universal-fields, FR-ruleset-character-builder — Skill choices
 */
export const SKILL_ICONS: Readonly<Record<string, LucideIcon>> = {
  acrobatics: User2Icon,
  arcana: Sparkles,
  athletics: Footprints,
  stealth: VenetianMask,
  animalHandling: PawPrint,
  sleightHand: LockKeyhole,
  history: Notebook,
  intimidation: User2Icon,
  insight: Brain,
  investigation: CircleQuestionMark,
  medicine: CrossIcon,
  nature: Sprout,
  perception: Eye,
  persuasion: MessageSquare,
  religion: Church,
  performance: MicVocal,
  survival: TreePine,
  deception: Drama,
};
