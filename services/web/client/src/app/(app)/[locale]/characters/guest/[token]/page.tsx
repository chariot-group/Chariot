"use client";

import { useParams } from "next/navigation";
import GuestCharacterView from "@/components/guest/GuestCharacterView";

/**
 * Guest sheet opened from its PDF QR code, without an account.
 * Route: /characters/guest/{token}
 * @see FR-character-builder-guest — Guest sheet page
 */
export default function GuestCharacterPage() {
  const params = useParams();
  return <GuestCharacterView token={String(params.token ?? "")} />;
}
