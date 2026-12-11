/**
 * Newsletter subscription from the profile switch and opt-out reasons.
 * @see FR-profile-gdpr: Newsletter consent
 */

/** Reasons offered in the unsubscribe dialog, in display order (same codes as the API). */
export const NEWSLETTER_UNSUBSCRIBE_REASONS = [
  "too-many-emails",
  "not-relevant",
  "never-subscribed",
  "no-longer-using",
  "other",
] as const;

export type NewsletterUnsubscribeReason = (typeof NEWSLETTER_UNSUBSCRIBE_REASONS)[number];

/** Maximum length of the « Other » text, after trimming. */
export const NEWSLETTER_COMMENT_MAX_LENGTH = 500;

/** Body of `PUT /user/me/newsletter`. */
export interface NewsletterUpdateDto {
  optIn: boolean;
  reasons?: NewsletterUnsubscribeReason[];
  comment?: string;
}

/** One confirmed opt-out returned by `GET /user/me/newsletter/feedback`. */
export interface NewsletterFeedbackEntry {
  reasons: NewsletterUnsubscribeReason[];
  comment: string | null;
  createdAt: string;
}

export type UnsubscribeFormError = "reasonRequired" | "otherRequired" | "otherTooLong";

/**
 * Builds the opt-out payload from the dialog state, or the error that blocks confirmation.
 * At least one reason is required; « other » needs a text, which is only sent with « other ».
 */
export function buildNewsletterUnsubscribe(
  selected: readonly NewsletterUnsubscribeReason[],
  otherText: string,
): { payload: NewsletterUpdateDto } | { error: UnsubscribeFormError } {
  const reasons = NEWSLETTER_UNSUBSCRIBE_REASONS.filter((reason) => selected.includes(reason));
  if (reasons.length === 0) return { error: "reasonRequired" };
  if (!reasons.includes("other")) {
    return { payload: { optIn: false, reasons } };
  }
  const comment = otherText.trim();
  if (!comment) return { error: "otherRequired" };
  if (comment.length > NEWSLETTER_COMMENT_MAX_LENGTH) return { error: "otherTooLong" };
  return { payload: { optIn: false, reasons, comment } };
}

export interface NewsletterSaveDeps<TUser> {
  send: (update: NewsletterUpdateDto) => Promise<TUser>;
  onSaved: (user: TUser) => void;
  notifySuccess: (optIn: boolean) => void;
  notifyError: () => void;
}

/**
 * Sends a subscription change. The stored user (hence the switch) only changes when the API
 * confirms it; a failure keeps the previous state and reports an error. Returns whether it saved.
 */
export async function saveNewsletterChange<TUser>(
  update: NewsletterUpdateDto,
  deps: NewsletterSaveDeps<TUser>,
): Promise<boolean> {
  try {
    deps.onSaved(await deps.send(update));
  } catch {
    deps.notifyError();
    return false;
  }
  deps.notifySuccess(update.optIn);
  return true;
}
