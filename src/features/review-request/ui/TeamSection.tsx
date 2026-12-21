import { useState } from "react";
import { Check, Phone, Shuffle, UsersRound, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { AdminRequestDetail, TeamOption } from "@/entities/help-request";
import { isBusy, type Team } from "@/entities/team";
import { cn, formatDistance, formatVnPhone } from "@/shared/lib";

const row =
  "grid w-full grid-cols-[18px_1fr_auto] items-center gap-3 rounded-xl border border-border px-3 py-2.5 text-left text-sm";
const chosen = "border-primary bg-[#f1f7f3] shadow-[inset_0_0_0_1px_var(--primary)]";

// The team for a request. Pending: the team the system chose, ready for the
// verify button, with "Change" opening the others (best first, full ones
// greyed). Verified: the team on its way, to call or to change.
export function TeamSection({
  detail,
  teams,
  value,
  onChange,
}: {
  detail: AdminRequestDetail;
  // Every team, for names and for picking one the chooser did not offer.
  teams: Team[];
  // The team chosen now: an id, or null for none.
  value: string | null;
  onChange: (teamId: string | null) => void;
}) {
  const { t, i18n } = useTranslation("admin");
  const [picking, setPicking] = useState(false);
  const { request } = detail;
  const ranked = detail.teams?.options ?? [];
  const suggestedId = detail.teams?.suggestedId ?? null;
  const category = t(`request:category.${request.category}`);
  const option = ranked.find((x) => x.team.id === value);
  // From the chooser while the team list is still loading.
  const team = value ? (teams.find((x) => x.id === value) ?? option?.team) : undefined;
  const verified = request.status === "verified";

  const loadOf = ({ team: x, distanceM }: TeamOption) =>
    t(isBusy(x) ? "team.busy" : "team.free", {
      distance: formatDistance(distanceM, i18n.language),
    });
  // Teams the chooser did not offer (out of range or other needs), still
  // there to pick by hand.
  const others = teams.filter((x) => x.active && !ranked.some((o) => o.team.id === x.id));

  const pick = (id: string | null) => {
    onChange(id);
    setPicking(false);
  };

  return (
    <section aria-labelledby="team-title" className="grid gap-2">
      <h3 id="team-title" className="flex items-center gap-2 text-[13px] text-muted-foreground">
        {t(picking ? "team.choose" : "team.title")}
        <span className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-primary">
          {picking ? (
            <span className="font-normal text-muted-foreground">{t("team.order")}</span>
          ) : (
            !verified &&
            value !== null &&
            value === suggestedId && (
              <>
                <Shuffle aria-hidden className="size-3.5" />
                {t("team.auto")}
              </>
            )
          )}
        </span>
      </h3>

      {picking ? (
        <ul className="grid gap-1.5">
          {ranked.map((x) => (
            <li key={x.team.id}>
              <button
                type="button"
                // Its own team counts this request: going back to it takes no new place.
                disabled={isBusy(x.team) && x.team.id !== value && x.team.id !== request.teamId}
                aria-pressed={x.team.id === value}
                onClick={() => pick(x.team.id)}
                className={cn(
                  row,
                  "hover:border-input disabled:opacity-55",
                  x.team.id === value && chosen,
                )}
              >
                <UsersRound
                  aria-hidden
                  className={cn(
                    "size-[18px]",
                    x.team.id === value ? "text-primary" : "text-muted-foreground",
                  )}
                />
                <span className="min-w-0">
                  <span className="block font-medium">{x.team.name}</span>
                  <span className="text-[13px] text-muted-foreground tabular-nums">
                    {loadOf(x)}
                    {x.team.id === suggestedId && ` · ${t("team.suggested")}`}
                  </span>
                </span>
                {x.team.id === value && <Check aria-hidden className="size-4 text-primary" />}
              </button>
            </li>
          ))}
          {others.map((x) => (
            <li key={x.id}>
              <button
                type="button"
                disabled={isBusy(x) && x.id !== value}
                aria-pressed={x.id === value}
                onClick={() => pick(x.id)}
                className={cn(
                  row,
                  "hover:border-input disabled:opacity-55",
                  x.id === value && chosen,
                )}
              >
                <UsersRound aria-hidden className="size-[18px] text-muted-foreground" />
                <span className="min-w-0">
                  <span className="block font-medium">{x.name}</span>
                  <span className="text-[13px] text-muted-foreground tabular-nums">
                    {t(isBusy(x) ? "teams.busy" : "teams.free")}
                  </span>
                </span>
              </button>
            </li>
          ))}
          <li>
            <button
              type="button"
              aria-pressed={value === null}
              onClick={() => pick(null)}
              className={cn(
                row,
                "border-transparent bg-muted hover:bg-secondary/80",
                value === null && chosen,
              )}
            >
              <X aria-hidden className="size-[18px] text-muted-foreground" />
              <span className="min-w-0">
                <span className="block font-medium">{t("team.noTeam")}</span>
                <span className="text-[13px] text-muted-foreground">{t("team.noTeamHint")}</span>
              </span>
            </button>
          </li>
        </ul>
      ) : team ? (
        <div className={cn(row, chosen)}>
          <UsersRound aria-hidden className="size-[18px] text-primary" />
          <span className="min-w-0">
            <span className="block font-medium">{team.name}</span>
            <span className="text-[13px] text-muted-foreground tabular-nums">
              {verified || !option
                ? t("team.leader", { phone: formatVnPhone(team.leaderPhone) })
                : loadOf(option)}
            </span>
          </span>
          <span className="flex items-center gap-1">
            {verified && (
              <a
                href={`tel:${team.leaderPhone}`}
                aria-label={t("team.call", { team: team.name })}
                className="grid size-8 place-items-center rounded-full text-primary hover:bg-primary/10"
              >
                <Phone aria-hidden className="size-4" />
              </a>
            )}
            <button
              type="button"
              onClick={() => setPicking(true)}
              className="rounded-md px-1.5 py-1 text-[13px] font-medium text-primary hover:bg-primary/10"
            >
              {t("team.change")}
            </button>
          </span>
        </div>
      ) : (
        <div className={cn(row, "grid-cols-[18px_1fr] border-transparent bg-muted")}>
          <UsersRound aria-hidden className="size-[18px] self-start text-muted-foreground" />
          <span className="min-w-0">
            <span className="block font-medium">
              {value === null && suggestedId ? t("team.noTeam") : t("team.noneTitle")}
            </span>
            {detail.teams?.none && (
              <span className="text-[13px] text-muted-foreground">
                {t(`team.${detail.teams.none}`, { category: category.toLowerCase() })}
              </span>
            )}
            <button
              type="button"
              onClick={() => setPicking(true)}
              className="mt-1 block text-[13px] font-medium text-primary hover:underline"
            >
              {t("team.manual")}
            </button>
          </span>
        </div>
      )}
    </section>
  );
}
