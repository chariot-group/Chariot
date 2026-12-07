"use client";

/** @see FR-admin-business-kpis (Acquired Accounts Drill-Down) */

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SortableHead } from "@/components/ui/SortableHead";
import { KeycloakUserId } from "@/components/KeycloakUserId";
import { PeriodControls } from "@/components/kpi/PeriodControls";
import { useBusinessPeriodLoader } from "@/hooks/useBusinessPeriodLoader";
import { fetchAcquiredAccounts } from "@/services/BusinessAnalyticsService";
import {
  ACCOUNTS_PAGE_SIZE,
  DEFAULT_ACCOUNT_SORT,
  accountsCountLabel,
  formatDateTime,
  identityFallbackLabel,
  nextAccountSort,
  paginate,
  sortAccounts,
  totalPages,
  type AccountSort,
  type AccountSortKey,
  userPaymentsHref,
} from "@/lib/acquiredAccounts";
import { userSessionsHref } from "@/lib/launchedSessions";
import { KpiInfo } from "@/components/kpi/KpiInfo";
import { cn, formatCents, formatDate } from "@/lib/utils";

const COLUMN_COUNT = 10;
const GAMES_PLAYED_INFO =
  "Nombre de tables lancées auxquelles le compte a participé, comme MJ ou joueur, depuis son inscription. 0 = n'a encore jamais joué (compte non activé dans l'entonnoir).";
const DOMAIN_LABELS = { session: "Session (tables lancées)", payment: "Paiement (achats)" } as const;

function Dash() {
  return <span className="text-muted-foreground">—</span>;
}

export default function AcquiredAccountsPage() {
  const [page, setPage] = useState(1);
  const [includeDeleted, setIncludeDeleted] = useState(false);
  const [sort, setSort] = useState<AccountSort>(DEFAULT_ACCOUNT_SORT);

  const loadData = useCallback(
    ({ from, to }: { from: string; to: string }) => fetchAcquiredAccounts({ from, to, includeDeleted }),
    [includeDeleted],
  );

  const loader = useBusinessPeriodLoader(
    loadData,
    "business-accounts-load-error",
    "Erreur lors du chargement des comptes créés",
  );

  const onPreset = useCallback(
    (index: number) => {
      setPage(1);
      loader.setPreset(index);
    },
    [loader],
  );

  const onSort = useCallback((key: AccountSortKey) => {
    setPage(1);
    setSort((current) => nextAccountSort(current, key));
  }, []);

  const data = loader.data;
  const sortedRows = useMemo(() => sortAccounts(data?.rows ?? [], sort), [data, sort]);
  const total = data?.total ?? 0;
  const pages = totalPages(sortedRows.length, ACCOUNTS_PAGE_SIZE);
  const currentPage = Math.min(page, pages);
  const rows = paginate(sortedRows, currentPage, ACCOUNTS_PAGE_SIZE);
  const ariaSort = (key: AccountSortKey) =>
    sort.key === key ? (sort.dir === "asc" ? ("ascending" as const) : ("descending" as const)) : undefined;
  const sortProps = { sortField: sort.key, sortDir: sort.dir, onToggle: onSort };
  const failed = data?.failed ?? [];
  const deletedUnknown = data ? data.deletedCount === null : false;

  return (
    <div className="space-y-4">
      <Link
        href="/business"
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-md text-sm text-muted-foreground hover:text-card-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <ArrowLeft
          className="h-3.5 w-3.5"
          aria-hidden
        />
        Retour au dashboard business
      </Link>

      <PeriodControls
        preset={loader.preset}
        period={loader.period}
        loading={loader.loading}
        onPreset={onPreset}
        onPeriod={loader.setPeriod}
        onRefresh={loader.load}
      />

      <label className="inline-flex w-fit cursor-pointer items-center gap-2 text-sm text-card-foreground">
        <input
          type="checkbox"
          className="h-4 w-4 cursor-pointer accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          checked={includeDeleted}
          onChange={(event) => {
            setPage(1);
            setIncludeDeleted(event.target.checked);
          }}
        />
        Inclure les comptes supprimés
      </label>

      {deletedUnknown ? (
        <p
          role="status"
          className="rounded-lg border border-(--yellow)/40 bg-(--yellow)/10 px-3 py-2 text-sm text-card-foreground">
          Keycloak est injoignable : les comptes supprimés ne peuvent pas être filtrés et les identités sont
          indisponibles.
        </p>
      ) : null}

      {loader.error ? (
        <p
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          Impossible de charger les comptes créés.
        </p>
      ) : null}

      {failed.length > 0 ? (
        <p
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          Données indisponibles : {failed.map((domain) => DOMAIN_LABELS[domain]).join(", ")}. Les autres colonnes
          restent affichées.
        </p>
      ) : null}

      <Card>
        <CardHeader className="pb-3">
          <CardTitle
            className="text-sm font-medium"
            aria-live="polite">
            {loader.loading && !data
              ? "Chargement…"
              : accountsCountLabel(total, data?.deletedCount ?? null, includeDeleted)}
          </CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <Table>
            <caption className="sr-only">
              Comptes créés sur la période, du plus récent au plus ancien, avec solde, dernière connexion, parties
              jouées et montant des achats
            </caption>
            <TableHeader>
              <TableRow>
                <TableHead
                  scope="col"
                  aria-sort={ariaSort("createdAt")}>
                  <SortableHead
                    field="createdAt"
                    {...sortProps}>
                    Créé le
                  </SortableHead>
                </TableHead>
                <TableHead scope="col">Pseudo</TableHead>
                <TableHead scope="col">Prénom</TableHead>
                <TableHead scope="col">Nom</TableHead>
                <TableHead scope="col">Email</TableHead>
                <TableHead
                  scope="col"
                  aria-sort={ariaSort("balance")}>
                  <SortableHead
                    field="balance"
                    {...sortProps}>
                    Solde (wheels)
                  </SortableHead>
                </TableHead>
                <TableHead
                  scope="col"
                  aria-sort={ariaSort("lastSeenAt")}>
                  <SortableHead
                    field="lastSeenAt"
                    {...sortProps}>
                    Dernière connexion
                  </SortableHead>
                </TableHead>
                <TableHead
                  scope="col"
                  aria-sort={ariaSort("launchedTables")}>
                  <span className="inline-flex items-center gap-1">
                    <SortableHead
                      field="launchedTables"
                      {...sortProps}>
                      Parties jouées
                    </SortableHead>
                    <KpiInfo
                      label="Parties jouées"
                      description={GAMES_PLAYED_INFO}
                    />
                  </span>
                </TableHead>
                <TableHead
                  scope="col"
                  aria-sort={ariaSort("totalSpentCents")}>
                  <SortableHead
                    field="totalSpentCents"
                    {...sortProps}>
                    Achats
                  </SortableHead>
                </TableHead>
                <TableHead scope="col">Keycloak ID</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody aria-busy={loader.loading}>
              {loader.loading ? (
                <TableRow>
                  <TableCell
                    colSpan={COLUMN_COUNT}
                    className="py-8 text-center text-muted-foreground">
                    Chargement…
                  </TableCell>
                </TableRow>
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={COLUMN_COUNT}
                    className="py-8 text-center text-muted-foreground">
                    {loader.error ? "Données indisponibles" : "Aucun compte créé sur la période"}
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => {
                  const fallback = identityFallbackLabel(row.identity);
                  return (
                    <TableRow key={row.keycloakId}>
                      <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                        {row.createdAt ? formatDate(row.createdAt) : <Dash />}
                      </TableCell>
                      <TableCell className="max-w-40 truncate text-sm font-medium text-card-foreground">
                        {fallback ? (
                          <Badge variant={row.identity === "deleted" ? "outline" : "secondary"}>{fallback}</Badge>
                        ) : (
                          (row.username ?? <Dash />)
                        )}
                      </TableCell>
                      <TableCell className="max-w-32 truncate text-sm">{row.firstName || <Dash />}</TableCell>
                      <TableCell className="max-w-32 truncate text-sm">{row.lastName || <Dash />}</TableCell>
                      <TableCell className="max-w-56 truncate text-sm">
                        {row.email ? <span title={row.email}>{row.email}</span> : <Dash />}
                      </TableCell>
                      <TableCell className="text-sm tabular-nums">{row.balance}</TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                        {row.lastSeenAt ? formatDateTime(row.lastSeenAt) : <Dash />}
                      </TableCell>
                      <TableCell className="text-sm">
                        {row.launchedTables === null ? (
                          <Dash />
                        ) : row.launchedTables === 0 ? (
                          <span className="text-muted-foreground">Aucune</span>
                        ) : (
                          <Link
                            href={userSessionsHref(row.keycloakId)}
                            aria-label={`Voir les ${row.launchedTables} session${row.launchedTables > 1 ? "s" : ""} de ${row.username ?? row.keycloakId}`}
                            className="cursor-pointer rounded-sm font-medium tabular-nums text-card-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                            {row.launchedTables}
                          </Link>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm tabular-nums">
                        {row.totalSpentCents === null ? (
                          <Dash />
                        ) : (
                          <Link
                            href={userPaymentsHref(row.keycloakId)}
                            aria-label={`Voir les paiements de ${row.username ?? row.keycloakId} (total ${formatCents(row.totalSpentCents)})`}
                            className={cn(
                              "cursor-pointer rounded-sm hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                              row.totalSpentCents === 0 ? "text-muted-foreground" : "font-medium text-card-foreground",
                            )}>
                            {formatCents(row.totalSpentCents)}
                          </Link>
                        )}
                      </TableCell>
                      <TableCell>
                        <KeycloakUserId userId={row.keycloakId} />
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {pages > 1 ? (
        <nav
          aria-label="Pagination des comptes créés"
          className="flex flex-col gap-2 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span aria-live="polite">
            Page {currentPage} sur {pages} — {total} résultat{total > 1 ? "s" : ""}
          </span>
          <div className="flex gap-1">
            <Button
              variant="outline"
              size="sm"
              className="cursor-pointer"
              aria-label="Page précédente"
              disabled={currentPage <= 1 || loader.loading}
              onClick={() => setPage(Math.max(1, currentPage - 1))}>
              Précédent
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="cursor-pointer"
              aria-label="Page suivante"
              disabled={currentPage >= pages || loader.loading}
              onClick={() => setPage(Math.min(pages, currentPage + 1))}>
              Suivant
            </Button>
          </div>
        </nav>
      ) : null}
    </div>
  );
}
