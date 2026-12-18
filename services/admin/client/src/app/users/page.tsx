"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Download, RefreshCw, Search } from "lucide-react";
import { toast } from "react-toastify";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SortableHead } from "@/components/ui/SortableHead";
import { EmailVerifiedBadge, NewsletterBadge, OptionalDate } from "@/components/users/UserBadges";
import { UserDetailPanel } from "@/components/users/UserDetailPanel";
import { formatDate } from "@/lib/utils";
import {
  DEFAULT_USER_DIRECTORY_FILTERS,
  downloadNewsletterExport,
  fetchUserDirectory,
  LOCALE_LABELS,
  toggleUserSort,
  USER_DIRECTORY_PAGE_SIZE,
  type DirectoryUser,
  type TriState,
  type UserDirectoryFilters,
  type UserSortField,
} from "@/services";

const COLUMN_COUNT = 8;
const SEARCH_DEBOUNCE_MS = 300;

function ariaSort(filters: UserDirectoryFilters, field: UserSortField): "ascending" | "descending" | "none" {
  if (filters.sort !== field) return "none";
  return filters.order === "asc" ? "ascending" : "descending";
}

/**
 * Read-only user directory: Keycloak identity + Chariot account, searchable and sortable.
 * @see FR-admin-user-directory
 */
export default function UsersPage() {
  const [filters, setFilters] = useState<UserDirectoryFilters>(DEFAULT_USER_DIRECTORY_FILTERS);
  const [searchInput, setSearchInput] = useState("");
  const [users, setUsers] = useState<DirectoryUser[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [selected, setSelected] = useState<DirectoryUser | null>(null);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError(false);
    try {
      const res = await fetchUserDirectory(filters);
      if (id !== requestId.current) return;
      setUsers(res.users);
      setTotal(res.total);
    } catch {
      if (id !== requestId.current) return;
      setError(true);
      setUsers([]);
      setTotal(0);
      toast.error("Erreur lors du chargement des utilisateurs", { toastId: "users-load-error" });
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(timeoutId);
  }, [load]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setFilters((f) => (f.search === searchInput ? f : { ...f, search: searchInput, page: 1 }));
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timeoutId);
  }, [searchInput]);

  const update = (patch: Partial<UserDirectoryFilters>) => setFilters((f) => ({ ...f, page: 1, ...patch }));

  const onSort = (field: UserSortField) => update(toggleUserSort(filters, field));

  const onExport = async () => {
    setExporting(true);
    try {
      await downloadNewsletterExport();
      toast.success("Export des inscrits newsletter téléchargé");
    } catch {
      toast.error("Erreur lors de l'export newsletter", { toastId: "newsletter-export-error" });
    } finally {
      setExporting(false);
    }
  };

  const totalPages = Math.ceil(total / USER_DIRECTORY_PAGE_SIZE);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <div className="flex min-w-0 flex-1 flex-col gap-1 sm:min-w-64">
          <label
            htmlFor="users-search"
            className="text-xs text-muted-foreground">
            Rechercher
          </label>
          <div className="relative">
            <Search
              className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="users-search"
              type="search"
              placeholder="E-mail, nom, prénom, username ou ID Keycloak…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="pl-8"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <span
            id="users-verified-label"
            className="text-xs text-muted-foreground">
            E-mail vérifié
          </span>
          <Select
            value={filters.verified}
            onValueChange={(v) => update({ verified: v as TriState })}>
            <SelectTrigger
              className="w-40 cursor-pointer"
              aria-labelledby="users-verified-label">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous</SelectItem>
              <SelectItem value="yes">Vérifiés</SelectItem>
              <SelectItem value="no">Non vérifiés</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1">
          <span
            id="users-newsletter-label"
            className="text-xs text-muted-foreground">
            Newsletter
          </span>
          <Select
            value={filters.newsletter}
            onValueChange={(v) => update({ newsletter: v as TriState })}>
            <SelectTrigger
              className="w-40 cursor-pointer"
              aria-labelledby="users-newsletter-label">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous</SelectItem>
              <SelectItem value="yes">Inscrits</SelectItem>
              <SelectItem value="no">Non inscrits</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="cursor-pointer"
            onClick={() => void load()}
            disabled={loading}
            aria-label="Rafraîchir la liste">
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
          </Button>
          <Button
            size="sm"
            className="cursor-pointer gap-1.5"
            onClick={() => void onExport()}
            disabled={exporting}
            aria-busy={exporting}>
            <Download
              className="h-3.5 w-3.5"
              aria-hidden="true"
            />
            Exporter les inscrits newsletter
          </Button>
        </div>
      </div>

      {/* Table */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle
            className="text-sm font-medium"
            aria-live="polite">
            {loading ? "Chargement…" : `${total} utilisateur${total > 1 ? "s" : ""}`}
          </CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <Table aria-busy={loading}>
            <TableHeader>
              <TableRow>
                <TableHead>Utilisateur</TableHead>
                <TableHead>E-mail</TableHead>
                <TableHead>Statut e-mail</TableHead>
                <TableHead>Newsletter</TableHead>
                <TableHead>Langue</TableHead>
                <TableHead aria-sort={ariaSort(filters, "registeredAt")}>
                  <SortableHead
                    field="registeredAt"
                    sortField={filters.sort}
                    sortDir={filters.order}
                    onToggle={onSort}>
                    Inscription
                  </SortableHead>
                </TableHead>
                <TableHead aria-sort={ariaSort(filters, "lastLoginAt")}>
                  <SortableHead
                    field="lastLoginAt"
                    sortField={filters.sort}
                    sortDir={filters.order}
                    onToggle={onSort}>
                    Dernière connexion
                  </SortableHead>
                </TableHead>
                <TableHead aria-sort={ariaSort(filters, "lastSeenAt")}>
                  <SortableHead
                    field="lastSeenAt"
                    sortField={filters.sort}
                    sortDir={filters.order}
                    onToggle={onSort}>
                    Dernière activité
                  </SortableHead>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading && users.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={COLUMN_COUNT}
                    className="py-8 text-center text-muted-foreground">
                    Chargement…
                  </TableCell>
                </TableRow>
              ) : error ? (
                <TableRow>
                  <TableCell
                    colSpan={COLUMN_COUNT}
                    className="py-8 text-center text-destructive"
                    role="alert">
                    Impossible de charger les utilisateurs. Réessayez avec le bouton Rafraîchir.
                  </TableCell>
                </TableRow>
              ) : users.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={COLUMN_COUNT}
                    className="py-8 text-center text-muted-foreground">
                    Aucun utilisateur
                  </TableCell>
                </TableRow>
              ) : (
                users.map((u) => (
                  <TableRow
                    key={u.keycloakId}
                    className="cursor-pointer"
                    onClick={() => setSelected(u)}>
                    <TableCell>
                      <button
                        type="button"
                        className="flex cursor-pointer flex-col items-start gap-0.5 rounded-sm text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        aria-label={`Voir le détail de ${u.displayName}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelected(u);
                        }}>
                        <span className="text-sm font-medium text-card-foreground hover:underline">
                          {u.displayName}
                        </span>
                        <span className="text-xs text-muted-foreground">@{u.username}</span>
                      </button>
                    </TableCell>
                    <TableCell className="text-sm text-card-foreground">{u.email ?? "—"}</TableCell>
                    <TableCell>
                      <EmailVerifiedBadge verified={u.emailVerified} />
                    </TableCell>
                    <TableCell>
                      <NewsletterBadge optIn={u.newsletterOptIn} />
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {u.locale ? (LOCALE_LABELS[u.locale] ?? u.locale) : "—"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                      {u.registeredAt ? formatDate(u.registeredAt) : "—"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                      <OptionalDate value={u.lastLoginAt} />
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                      <OptionalDate value={u.lastSeenAt} />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <nav
          aria-label="Pagination des utilisateurs"
          className="flex flex-col gap-2 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>
            Page {filters.page} sur {totalPages} — {total} résultat{total > 1 ? "s" : ""}
          </span>
          <div className="flex gap-1">
            <Button
              variant="outline"
              size="sm"
              className="cursor-pointer"
              disabled={filters.page <= 1}
              onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>
              Précédent
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="cursor-pointer"
              disabled={filters.page >= totalPages}
              onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>
              Suivant
            </Button>
          </div>
        </nav>
      )}

      <UserDetailPanel
        user={selected}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      />
    </div>
  );
}
