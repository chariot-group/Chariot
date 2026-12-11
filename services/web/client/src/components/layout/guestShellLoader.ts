import { createLazyComponentLoader } from "@/lib/lazyComponentLoader";
import type { GuestShellProps } from "@/components/layout/GuestShell";

/**
 * Frame of the pages open without an account, a separate chunk so the auth gate stays light.
 * @see FR-character-builder-guest, FR-web-first-load-performance
 */
export const guestShellLoader = createLazyComponentLoader<GuestShellProps>(
  () => import("@/components/layout/GuestShell"),
);
