/** @see FR-admin-user-directory */
import { getAdventureApiClient } from "@/services/ApiService";
import {
  buildUserDirectoryParams,
  newsletterExportFilename,
  type DirectoryUser,
  type DirectoryUserDetail,
  type UserDirectoryFilters,
} from "@/lib/userDirectory";

export * from "@/lib/userDirectory";

export async function fetchUserDirectory(
  filters: UserDirectoryFilters,
): Promise<{ users: DirectoryUser[]; total: number }> {
  const res = await getAdventureApiClient().get("/admin/users", { params: buildUserDirectoryParams(filters) });
  return { users: res.data.data ?? [], total: res.data.pagination?.totalItems ?? 0 };
}

export async function fetchUserDetail(keycloakId: string): Promise<DirectoryUserDetail> {
  const res = await getAdventureApiClient().get(`/admin/users/${encodeURIComponent(keycloakId)}`);
  return res.data.data;
}

export async function downloadNewsletterExport(): Promise<void> {
  const res = await getAdventureApiClient().get<Blob>("/admin/users/newsletter-export", { responseType: "blob" });
  const url = URL.createObjectURL(res.data);
  const link = document.createElement("a");
  link.href = url;
  link.download = newsletterExportFilename();
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Revoked later: an immediate revoke can cancel the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
