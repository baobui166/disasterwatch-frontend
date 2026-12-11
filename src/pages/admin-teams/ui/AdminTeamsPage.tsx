import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { CATEGORY_ICON, useLiveAdminRequests, useOpenCountByTeam } from "@/entities/help-request";
import { type Team, useLiveTeams, useTeams } from "@/entities/team";
import { TeamForm, useSaveTeam } from "@/features/edit-team";
import { ROUTES } from "@/shared/config";
import { errorMessage } from "@/shared/i18n";
import { cn, formatVnPhone, useMediaQuery } from "@/shared/lib";
import { Button, Switch } from "@/shared/ui";
import { AdminBar } from "@/widgets/header";
import { BaseMap } from "./BaseMap";

// Hue, where a first team most likely starts; later ones start at the first.
const FALLBACK_BASE = { lat: 16.4637, lng: 107.5909 };
const NEW = "new";

// The relief teams the system picks from (admin-dashboard-flow 5.6): each
// with how busy it is right now, a switch to rest it, and the form to add or
// change one beside the list (on a phone, in its place).
export function AdminTeamsPage() {
  const { t, i18n } = useTranslation("admin");
  const { teamId } = useParams();
  const navigate = useNavigate();
  const client = useQueryClient();
  const wide = useMediaQuery("(min-width: 1024px)");
  const { data: teams, isPending } = useTeams();
  useLiveTeams(client);
  // How busy each team is comes from the live open requests, so it moves as
  // requests are verified and closed.
  const busy = useOpenCountByTeam();
  useLiveAdminRequests();
  const save = useSaveTeam();

  useEffect(() => {
    document.title = t("teams.title");
    return () => {
      document.title = t("common:appName");
    };
  }, [t]);

  const list = (teams ?? []).map((team) => ({ ...team, openCount: busy.get(team.id) ?? 0 }));
  const editing = teamId && teamId !== NEW ? list.find((x) => x.id === teamId) : undefined;
  const formOpen = teamId === NEW || editing !== undefined;
  const go = (id?: string) => navigate(id ? `${ROUTES.adminTeams}/${id}` : ROUTES.adminTeams);

  const toggle = (team: Team, active: boolean) =>
    save.mutate(
      { id: team.id, body: { active } },
      { onError: (error) => toast.error(errorMessage(error)) },
    );

  const activeCount = list.filter((x) => x.active).length;
  const openCount = list.reduce((sum, x) => sum + x.openCount, 0);

  const table = (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto grid max-w-5xl gap-4 px-4 py-5 md:px-8 md:py-8">
        <div className="flex flex-wrap items-end gap-3">
          <div className="mr-auto grid gap-1">
            {/* On a phone the bar names the page. */}
            <h1 className="text-2xl font-semibold tracking-tight max-md:sr-only">
              {t("teams.title")}
            </h1>
            <p className="text-sm text-muted-foreground tabular-nums">
              {t("teams.summary", { active: activeCount, count: openCount })}
            </p>
          </div>
          <Button className="h-10 rounded-xl" onClick={() => go(NEW)}>
            <Plus aria-hidden className="size-4" />
            {t("teams.add")}
          </Button>
        </div>

        {!isPending && list.length === 0 && (
          <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
            {t("teams.empty")}
          </p>
        )}

        {list.length > 0 && (
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground max-md:sr-only">
              <tr className="[&>th]:px-3 [&>th]:pb-2 [&>th]:font-medium">
                <th>{t("teams.cols.team")}</th>
                <th>{t("teams.cols.needs")}</th>
                <th>{t("teams.cols.radius")}</th>
                <th>{t("teams.cols.load")}</th>
                <th className="text-right">{t("teams.cols.active")}</th>
              </tr>
            </thead>
            <tbody>
              {list.map((team) => {
                const full = team.openCount >= team.capacity;
                return (
                  <tr
                    key={team.id}
                    onClick={() => go(team.id)}
                    className={cn(
                      "cursor-pointer border-t border-border hover:bg-muted/60 max-md:grid max-md:grid-cols-[1fr_auto] max-md:gap-x-3 max-md:gap-y-1 max-md:py-3 [&>td]:px-3 md:[&>td]:py-3",
                      team.id === teamId && "bg-[#f1f7f3] hover:bg-[#f1f7f3]",
                      !team.active && "text-muted-foreground",
                    )}
                  >
                    <td>
                      {/* The row's link for the keyboard; the row itself takes the click. */}
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          go(team.id);
                        }}
                        className="rounded-md text-left font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                      >
                        {team.name}
                      </button>
                      <span className="block text-[13px] text-muted-foreground tabular-nums">
                        {formatVnPhone(team.leaderPhone)}
                      </span>
                    </td>
                    <td className="max-md:hidden">
                      <span className="flex gap-2 text-muted-foreground">
                        {team.categories.map((c) => {
                          const Icon = CATEGORY_ICON[c];
                          return (
                            <Icon
                              key={c}
                              className="size-4"
                              aria-label={t(`request:category.${c}`)}
                              role="img"
                            />
                          );
                        })}
                      </span>
                    </td>
                    <td className="tabular-nums max-md:hidden">
                      {t("teams.km", { km: team.radiusKm.toLocaleString(i18n.language) })}
                    </td>
                    <td className="max-md:col-start-1">
                      {team.active ? (
                        <span className="grid max-w-40 gap-1">
                          <span
                            className={cn(
                              "text-[13px] tabular-nums",
                              full && "font-medium text-destructive",
                            )}
                          >
                            {t(full ? "teams.loadFull" : "teams.load", {
                              open: team.openCount,
                              capacity: team.capacity,
                            })}
                          </span>
                          <span className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                            <span
                              className={cn(
                                "block h-full rounded-full",
                                full ? "bg-destructive" : "bg-primary",
                              )}
                              style={{
                                width: `${Math.min(100, (team.openCount / team.capacity) * 100)}%`,
                              }}
                            />
                          </span>
                        </span>
                      ) : (
                        <span className="text-[13px]">{t("teams.resting")}</span>
                      )}
                    </td>
                    <td
                      className="text-right max-md:col-start-2 max-md:row-span-2 max-md:row-start-1 max-md:self-center"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <Switch
                        checked={team.active}
                        onCheckedChange={(on) => toggle(team, on)}
                        aria-label={t("teams.toggle", { name: team.name })}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );

  const form = formOpen && (
    <TeamForm
      key={teamId}
      team={editing}
      defaultBase={list[0]?.base ?? FALLBACK_BASE}
      renderPlace={({ base, radiusKm, onBase }) => (
        <BaseMap base={base} radiusKm={radiusKm} onBase={onBase} label={t("teams.form.placeMap")} />
      )}
      onSaved={(team) => go(team.id)}
      onCancel={() => go()}
      className="flex-1"
    />
  );

  return (
    <div className="flex h-dvh flex-col bg-card md:bg-background">
      <AdminBar />
      {wide ? (
        // Two panels under the floating bar, set in from the edges as it is.
        <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_440px] gap-3 px-4 pt-3 pb-4">
          <div className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-border bg-card">
            {table}
          </div>
          <section className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-border bg-card">
            {form || (
              <p className="m-auto px-6 text-center text-sm text-muted-foreground">
                {t("teams.pick")}
              </p>
            )}
          </section>
        </div>
      ) : formOpen ? (
        <section className="flex min-h-0 flex-1 flex-col bg-card">
          <button
            type="button"
            onClick={() => go()}
            className="flex h-11 shrink-0 items-center gap-1 border-b border-border px-2 text-sm font-medium"
          >
            <ChevronLeft aria-hidden className="size-5" />
            {t("teams.title")}
          </button>
          {form}
        </section>
      ) : (
        table
      )}
    </div>
  );
}
