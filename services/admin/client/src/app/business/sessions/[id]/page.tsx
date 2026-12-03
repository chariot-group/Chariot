"use client";

/** @see FR-admin-business-kpis (Launched Sessions Drill-Down) */

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { KeycloakUserId } from "@/components/KeycloakUserId";
import { fetchLaunchedSession, type LaunchedSessionDetailBundle } from "@/services/BusinessAnalyticsService";
import { formatDateTime } from "@/lib/acquiredAccounts";
import {
  END_STATE_LABELS,
  ROLE_LABELS,
  campaignLabel,
  characterLabel,
  formatDuration,
  userLabel,
  userSessionsHref,
} from "@/lib/launchedSessions";
import { cn } from "@/lib/utils";

const COLUMN_COUNT = 7;
const LINK_CLASS =
  "cursor-pointer rounded-sm hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

type LoadState =
  | { kind: "loading" }
  | { kind: "error"; notFound: boolean }
  | { kind: "ready"; data: LaunchedSessionDetailBundle };

function isNotFound(error: unknown): boolean {
  return (error as { response?: { status?: number } })?.response?.status === 404;
}

export default function LaunchedSessionDetailPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Chargement…</p>}>
      <LaunchedSessionDetailContent />
    </Suspense>
  );
}

function LaunchedSessionDetailContent() {
  const { id } = useParams<{ id: string }>();
  const userId = useSearchParams().get("userId")?.trim() || null;
  const [state, setState] = useState<LoadState>({ kind: "loading" });

  const load = useCallback(async () => {
    setState({ kind: "loading" });
    try {
      setState({ kind: "ready", data: await fetchLaunchedSession(id) });
    } catch (error) {
      setState({ kind: "error", notFound: isNotFound(error) });
    }
  }, [id]);

  useEffect(() => {
    const timeoutId = setTimeout(() => void load(), 0);
    return () => clearTimeout(timeoutId);
  }, [load]);

  const backHref = userId ? userSessionsHref(userId) : "/business/sessions";

  return (
    <div className="space-y-4">
      <Link
        href={backHref}
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-md text-sm text-muted-foreground hover:text-card-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <ArrowLeft
          className="h-3.5 w-3.5"
          aria-hidden
        />
        Retour à la liste des sessions
      </Link>

      {state.kind === "loading" ? (
        <p
          role="status"
          className="text-sm text-muted-foreground">
          Chargement de la session…
        </p>
      ) : state.kind === "error" ? (
        <p
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {state.notFound ? "Session introuvable ou jamais lancée." : "Impossible de charger la session."}
        </p>
      ) : (
        <SessionDetail data={state.data} />
      )}
    </div>
  );
}

function InfoItem({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm text-card-foreground">{children}</dd>
    </div>
  );
}

function SessionDetail({ data }: { data: LaunchedSessionDetailBundle }) {
  const { session, lookup } = data;
  const gm = userLabel(lookup, session.creatorUserId);
  const campaign = campaignLabel(lookup, session.campaignId);

  return (
    <>
      {!lookup ? (
        <p
          role="status"
          className="rounded-lg border border-(--yellow)/40 bg-(--yellow)/10 px-3 py-2 text-sm text-card-foreground">
          Les pseudos, personnages et campagnes n&apos;ont pas pu être résolus : les identifiants bruts sont affichés.
        </p>
      ) : null}

      {!session.snapshotRecorded ? (
        <p
          role="status"
          className="rounded-lg border border-border bg-muted px-3 py-2 text-sm text-muted-foreground">
          Session lancée avant l&apos;enregistrement des dépôts : les wheels par membre ne sont pas connues et seuls
          les membres encore présents en base sont listés.
        </p>
      ) : null}

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex flex-wrap items-center gap-2 text-sm font-medium">
            <span>{campaign}</span>
            <code className="text-xs text-muted-foreground">{session.code}</code>
            <Badge variant={session.endState === "ongoing" ? "default" : "outline"}>
              {END_STATE_LABELS[session.endState]}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <InfoItem label="MJ">
              <Link
                href={userSessionsHref(session.creatorUserId)}
                aria-label={`Voir les sessions de ${gm}`}
                className={LINK_CLASS}>
                {gm}
              </Link>
            </InfoItem>
            <InfoItem label="Créée le">{formatDateTime(session.createdAt)}</InfoItem>
            <InfoItem label="Lancée le">{formatDateTime(session.launchedAt)}</InfoItem>
            <InfoItem label="Terminée le">{session.endedAt ? formatDateTime(session.endedAt) : "En cours"}</InfoItem>
            <InfoItem label="Durée">
              <span className="tabular-nums">{formatDuration(session.durationMs)}</span>
              {session.endState === "ongoing" ? <span className="text-muted-foreground"> (en cours)</span> : null}
            </InfoItem>
            <InfoItem label="Participants au lancement">
              <span className="tabular-nums">{session.participantCount}</span>
            </InfoItem>
            <InfoItem label="Wheels déposées">
              {session.totalWheels === null ? (
                <span className="text-muted-foreground">Non enregistré</span>
              ) : (
                <span className="tabular-nums">{session.totalWheels}</span>
              )}
            </InfoItem>
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium">
            {session.members.length} membre{session.members.length > 1 ? "s" : ""}
          </CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <Table>
            <caption className="sr-only">
              Membres de la session {session.code} avec rôle, personnage joué, wheels déposées, date d&apos;arrivée et
              présence
            </caption>
            <TableHeader>
              <TableRow>
                <TableHead scope="col">Pseudo</TableHead>
                <TableHead scope="col">Rôle</TableHead>
                <TableHead scope="col">Personnage joué</TableHead>
                <TableHead scope="col">Wheels déposées</TableHead>
                <TableHead scope="col">Rejoint le</TableHead>
                <TableHead scope="col">Présence</TableHead>
                <TableHead scope="col">Keycloak ID</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {session.members.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={COLUMN_COUNT}
                    className="py-8 text-center text-muted-foreground">
                    Aucun membre enregistré
                  </TableCell>
                </TableRow>
              ) : (
                session.members.map((member) => {
                  const pseudo = userLabel(lookup, member.userId);
                  const character = characterLabel(lookup, member.characterId);
                  const changed =
                    member.launchCharacterId !== null && member.launchCharacterId !== member.characterId;
                  return (
                    <TableRow key={member.userId}>
                      <TableCell className="max-w-40 truncate text-sm font-medium">
                        <Link
                          href={userSessionsHref(member.userId)}
                          aria-label={`Voir les sessions de ${pseudo}`}
                          className={LINK_CLASS}>
                          {pseudo}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <Badge variant={member.role === "gameMaster" ? "default" : "secondary"}>
                          {ROLE_LABELS[member.role]}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-56 text-sm">
                        <span className={cn(member.characterId ? "text-card-foreground" : "text-muted-foreground")}>
                          {character}
                        </span>
                        {changed ? (
                          <span className="block text-xs text-muted-foreground">
                            Au lancement : {characterLabel(lookup, member.launchCharacterId)}
                          </span>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-sm tabular-nums">
                        {member.wheelsDeposited === null ? (
                          <span className="text-muted-foreground">Non enregistré</span>
                        ) : (
                          member.wheelsDeposited
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                        {formatDateTime(member.joinedAt)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm">
                        {member.present ? (
                          session.endState === "ongoing" ? "Présent" : "Jusqu'à la fin"
                        ) : (
                          <span className="text-muted-foreground">Parti en cours de session</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <KeycloakUserId userId={member.userId} />
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}
