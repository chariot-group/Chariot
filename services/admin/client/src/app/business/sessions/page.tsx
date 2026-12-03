"use client";

/** @see FR-admin-business-kpis (Launched Sessions Drill-Down) */

import { Suspense, useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SortableHead } from "@/components/ui/SortableHead";
import { PeriodControls } from "@/components/kpi/PeriodControls";
import { useBusinessPeriodLoader } from "@/hooks/useBusinessPeriodLoader";
import { fetchLaunchedSessions } from "@/services/BusinessAnalyticsService";
import { formatDateTime, paginate, totalPages } from "@/lib/acquiredAccounts";
import {
  DEFAULT_SESSION_SORT,
  END_STATE_LABELS,
  SESSIONS_PAGE_SIZE,
  campaignLabel,
  formatDuration,
  nextSessionSort,
  sessionDetailHref,
  sortSessions,
  userLabel,
  userSessionsHref,
  type SessionSort,
  type SessionSortKey,
} from "@/lib/launchedSessions";
import { cn } from "@/lib/utils";

const COLUMN_COUNT = 8;
const LINK_CLASS =
  "cursor-pointer rounded-sm hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export default function LaunchedSessionsPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Chargement…</p>}>
      <LaunchedSessionsContent />
    </Suspense>
  );
}

function LaunchedSessionsContent() {
  const searchParams = useSearchParams();
  const userId = searchParams.get("userId")?.trim() || null;
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<SessionSort>(DEFAULT_SESSION_SORT);

  const loadData = useCallback(
    ({ from, to }: { from: string; to: string }) =>
      fetchLaunchedSessions(userId ? { userId } : { from, to }),
    [userId],
  );

  const loader = useBusinessPeriodLoader(
    loadData,
    "business-sessions-load-error",
    "Erreur lors du chargement des sessions",
  );

  const onPreset = useCallback(
    (index: number) => {
      setPage(1);
      loader.setPreset(index);
    },
    [loader],
  );

  const onSort = useCallback((key: SessionSortKey) => {
    setPage(1);
    setSort((current) => nextSessionSort(current, key));
  }, []);

  const data = loader.data;
  const lookup = data?.lookup ?? null;
  const sortedRows = useMemo(() => sortSessions(data?.sessions ?? [], sort), [data, sort]);
  const total = sortedRows.length;
  const pages = totalPages(total, SESSIONS_PAGE_SIZE);
  const currentPage = Math.min(page, pages);
  const rows = paginate(sortedRows, currentPage, SESSIONS_PAGE_SIZE);
  const hasLegacy = sortedRows.some((row) => !row.snapshotRecorded);
  const ariaSort = (key: SessionSortKey) =>
    sort.key === key ? (sort.dir === "asc" ? ("ascending" as const) : ("descending" as const)) : undefined;
  const sortProps = { sortField: sort.key, sortDir: sort.dir, onToggle: onSort };
  const filteredUser = userId ? userLabel(lookup, userId) : null;

  return (
    <div className="space-y-4">
      <Link
        href={userId ? "/business/accounts" : "/business"}
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-md text-sm text-muted-foreground hover:text-card-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <ArrowLeft
          className="h-3.5 w-3.5"
          aria-hidden
        />
        {userId ? "Retour aux comptes créés" : "Retour au dashboard business"}
      </Link>

      {userId ? (
        <div className="flex flex-wrap items-center gap-2 text-sm text-card-foreground">
          <span>Sessions du compte, toutes périodes :</span>
          <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-3 py-1">
            <span className="max-w-48 truncate font-medium">{filteredUser}</span>
            <Link
              href="/business/sessions"
              aria-label={`Retirer le filtre sur le compte ${filteredUser}`}
              className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:text-card-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <X
                className="h-3.5 w-3.5"
                aria-hidden
              />
            </Link>
          </span>
        </div>
      ) : (
        <PeriodControls
          preset={loader.preset}
          period={loader.period}
          loading={loader.loading}
          onPreset={onPreset}
          onPeriod={loader.setPeriod}
          onRefresh={loader.load}
        />
      )}

      {loader.error ? (
        <p
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          Impossible de charger les sessions.
        </p>
      ) : null}

      {data && !lookup ? (
        <p
          role="status"
          className="rounded-lg border border-(--yellow)/40 bg-(--yellow)/10 px-3 py-2 text-sm text-card-foreground">
          Les pseudos et noms de campagnes n&apos;ont pas pu être résolus : les identifiants bruts sont affichés.
        </p>
      ) : null}

      {hasLegacy ? (
        <p
          role="status"
          className="rounded-lg border border-border bg-muted px-3 py-2 text-sm text-muted-foreground">
          Certaines sessions ont été lancées avant l&apos;enregistrement des dépôts : leurs wheels sont « Non
          enregistré » et leurs membres sont ceux encore présents en base.
        </p>
      ) : null}

      <Card>
        <CardHeader className="pb-3">
          <CardTitle
            className="text-sm font-medium"
            aria-live="polite">
            {loader.loading && !data
              ? "Chargement…"
              : `${total} session${total > 1 ? "s" : ""} lancée${total > 1 ? "s" : ""}`}
          </CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <Table>
            <caption className="sr-only">
              {userId
                ? `Sessions lancées auxquelles ${filteredUser} a participé, toutes périodes`
                : "Sessions lancées sur la période, de la plus récente à la plus ancienne"}
              , avec campagne, MJ, participants, durée, fin de session et wheels déposées
            </caption>
            <TableHeader>
              <TableRow>
                <TableHead
                  scope="col"
                  aria-sort={ariaSort("launchedAt")}>
                  <SortableHead
                    field="launchedAt"
                    {...sortProps}>
                    Lancée le
                  </SortableHead>
                </TableHead>
                <TableHead scope="col">Campagne</TableHead>
                <TableHead scope="col">MJ</TableHead>
                <TableHead
                  scope="col"
                  aria-sort={ariaSort("participantCount")}>
                  <SortableHead
                    field="participantCount"
                    {...sortProps}>
                    Participants
                  </SortableHead>
                </TableHead>
                <TableHead
                  scope="col"
                  aria-sort={ariaSort("durationMs")}>
                  <SortableHead
                    field="durationMs"
                    {...sortProps}>
                    Durée
                  </SortableHead>
                </TableHead>
                <TableHead scope="col">Fin</TableHead>
                <TableHead scope="col">Wheels</TableHead>
                <TableHead scope="col">
                  <span className="sr-only">Détail</span>
                </TableHead>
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
                    {loader.error
                      ? "Données indisponibles"
                      : userId
                        ? "Aucune session lancée pour ce compte"
                        : "Aucune session lancée sur la période"}
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => {
                  const gm = userLabel(lookup, row.creatorUserId);
                  const campaign = campaignLabel(lookup, row.campaignId);
                  return (
                    <TableRow key={row.id}>
                      <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                        {formatDateTime(row.launchedAt)}
                      </TableCell>
                      <TableCell className="max-w-48 truncate text-sm text-card-foreground">{campaign}</TableCell>
                      <TableCell className="max-w-40 truncate text-sm">
                        <Link
                          href={userSessionsHref(row.creatorUserId)}
                          aria-label={`Voir les sessions de ${gm}`}
                          className={LINK_CLASS}>
                          {gm}
                        </Link>
                      </TableCell>
                      <TableCell className="text-sm tabular-nums">{row.participantCount}</TableCell>
                      <TableCell className="whitespace-nowrap text-sm tabular-nums">
                        {formatDuration(row.durationMs)}
                        {row.endState === "ongoing" ? (
                          <span className="text-muted-foreground"> (en cours)</span>
                        ) : null}
                      </TableCell>
                      <TableCell>
                        <Badge variant={row.endState === "ongoing" ? "default" : "outline"}>
                          {END_STATE_LABELS[row.endState]}
                        </Badge>
                      </TableCell>
                      <TableCell className={cn("text-sm", row.totalWheels === null ? "text-muted-foreground" : "tabular-nums")}>
                        {row.totalWheels === null ? "Non enregistré" : row.totalWheels}
                      </TableCell>
                      <TableCell>
                        <Link
                          href={sessionDetailHref(row.id, userId)}
                          aria-label={`Voir le détail de la session ${row.code} (${campaign})`}
                          className={cn(LINK_CLASS, "text-sm font-medium text-primary")}>
                          Détail
                        </Link>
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
          aria-label="Pagination des sessions"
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
