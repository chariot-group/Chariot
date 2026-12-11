"use client";

import { useContext, useSyncExternalStore } from "react";
import { ReactReduxContext } from "react-redux";
import { isFieldHelpShown } from "@/lib/fieldHelpPreference";
import type { RootState } from "@/store";

const noSubscription = () => () => {};

/**
 * Whether the « ? » field help of the character sheet is shown for the current user
 * (FR-character-field-help: Display preference). The help is a leaf of many sheet views, some of
 * them rendered outside the Redux provider (previews, isolated renders): without a store it falls
 * back to the default, shown.
 */
export function useFieldHelpShown(): boolean {
  const store = useContext(ReactReduxContext)?.store;
  const read = () => (store ? isFieldHelpShown((store.getState() as RootState).user.user) : true);
  // Same reading on the server and the client: the store is the source on both sides.
  return useSyncExternalStore(store ? store.subscribe : noSubscription, read, read);
}
