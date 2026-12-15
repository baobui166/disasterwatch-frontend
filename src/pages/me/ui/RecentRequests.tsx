import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { type HelpRequest, isOpen, StatusBadge } from "@/entities/help-request";
import { ROUTES } from "@/shared/config";
import { cn, formatVnPhone } from "@/shared/lib";
import { dayTime } from "../lib/time";
import { Panel } from "@/shared/ui";

const badge = "rounded-[6px]";

// The account's latest help requests: a short list on a phone, a table from
// a tablet up (with the team that will call on a computer). Each opens the
// request in "My requests".
export function RecentRequests({ requests }: { requests: HelpRequest[] }) {
  const { t, i18n } = useTranslation();
  const { t: tr } = useTranslation("request");
  const lang = i18n.language;
  const link = (r: HelpRequest) => `${ROUTES.myRequests}/${r.id}`;
  const urgency = (r: HelpRequest) =>
    t("me.recent.urgency", { level: tr(`urgency.${r.urgency}`).toLocaleLowerCase(lang) });

  return (
    <Panel
      id="recent"
      title={t("me.recent.title")}
      className="xl:col-span-2"
      bodyClassName="px-0 pt-3 pb-0"
      action={
        requests.length > 0 && (
          <Link
            to={ROUTES.myRequests}
            className="text-[13px] font-medium text-primary hover:underline"
          >
            {t("me.recent.all")}
          </Link>
        )
      }
    >
      {requests.length === 0 ? (
        <div className="grid justify-items-start gap-1 px-5 pb-5">
          <p className="text-sm text-muted-foreground">{t("me.recent.empty")}</p>
          <Link
            to={ROUTES.newRequest}
            className="text-[13px] font-medium text-primary hover:underline"
          >
            {t("me.recent.send")}
          </Link>
        </div>
      ) : (
        <>
          <ul className="md:hidden">
            {requests.slice(0, 3).map((r) => (
              <li key={r.id} className="border-t border-foreground/8 first:border-t-0">
                <Link
                  to={link(r)}
                  className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 px-5 py-3 outline-none hover:bg-muted/40 focus-visible:bg-muted/60"
                >
                  <span className="font-medium">
                    {tr(`category.${r.category}`)} · {tr(`urgency.${r.urgency}`)}
                  </span>
                  <StatusBadge status={r.status} className={cn(badge, "row-span-2")} />
                  <span className="text-[13px] text-muted-foreground">
                    <span className="font-mono tabular-nums">{dayTime(r.createdAt)}</span>
                    {r.team && ` · ${r.team.name}`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <table className="hidden w-full border-collapse text-sm md:table">
            <thead>
              <tr className="bg-muted/60 text-left text-xs text-muted-foreground">
                <th className="h-9 border-y border-foreground/8 px-5 font-medium">
                  {t("me.recent.request")}
                </th>
                <th className="h-9 border-y border-foreground/8 px-5 font-medium">
                  {t("me.recent.sentAt")}
                </th>
                <th className="hidden h-9 border-y border-foreground/8 px-5 font-medium xl:table-cell">
                  {t("me.recent.team")}
                </th>
                <th className="h-9 border-y border-foreground/8 px-5 font-medium">
                  {t("me.recent.status")}
                </th>
              </tr>
            </thead>
            <tbody>
              {requests.slice(0, 5).map((r) => (
                <tr
                  key={r.id}
                  className={cn(
                    "border-b border-foreground/8 last:border-b-0",
                    !isOpen(r) && "text-foreground/70",
                  )}
                >
                  <td className="h-[52px] px-5">
                    <Link to={link(r)} className="font-medium hover:underline">
                      {tr(`category.${r.category}`)}
                    </Link>
                    <span className="block text-xs text-muted-foreground">{urgency(r)}</span>
                  </td>
                  <td className="px-5 font-mono text-[13px] text-foreground/75 tabular-nums">
                    {dayTime(r.createdAt)}
                  </td>
                  <td className="hidden px-5 xl:table-cell">
                    {r.team ? (
                      <>
                        {r.team.name}
                        <span className="block font-mono text-xs text-muted-foreground tabular-nums">
                          {formatVnPhone(r.team.leaderPhone)}
                        </span>
                      </>
                    ) : (
                      <span className="text-muted-foreground">{t("me.recent.noTeam")}</span>
                    )}
                  </td>
                  <td className="px-5">
                    <StatusBadge status={r.status} className={badge} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </Panel>
  );
}
