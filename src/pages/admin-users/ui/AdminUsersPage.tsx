import { useEffect, useState } from "react";
import { Ban, Check, Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { type AdminUser, type UserListParams, useAdminUsers } from "@/entities/user";
import { BanUserDialog } from "@/features/ban-user";
import { cn, formatVnPhone, useDebouncedValue, useMediaQuery } from "@/shared/lib";
import { Button } from "@/shared/ui";
import { AdminBar } from "@/widgets/header";
import { lastLogin } from "./lastLogin";

const PAGE_SIZE = 50;
// From this many refused requests, the count is red and the row marked for a
// closer look (unless the account is already blocked).
const OFTEN_REFUSED = 3;
const FILTERS = ["all", "banned"] as const;

// "Khoá" with its sign, or "Mở khoá": a small outlined button at the row's end.
function BanButton({
  person,
  onClick,
  className,
}: {
  person: AdminUser;
  onClick: () => void;
  className?: string;
}) {
  const { t } = useTranslation("admin");
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-card px-3 text-[13px] font-medium whitespace-nowrap shadow-[inset_0_0_0_1px_var(--input)] outline-none hover:bg-[#f4f5f2] focus-visible:ring-[3px] focus-visible:ring-ring/50",
        !person.isBanned && "text-destructive",
        className,
      )}
    >
      {person.isBanned ? (
        <Check aria-hidden className="size-4 max-md:hidden" />
      ) : (
        <Ban aria-hidden className="size-4" />
      )}
      {t(person.isBanned ? "users.unban" : "users.ban")}
    </button>
  );
}

// "Admin" or "Đã khoá" after the name.
function Badges({ person }: { person: AdminUser }) {
  const { t } = useTranslation("admin");
  return (
    <>
      {person.role === "admin" && (
        <span className="ml-1.5 inline-block rounded-md bg-muted px-2 py-px text-xs font-medium text-foreground">
          {t("users.admin")}
        </span>
      )}
      {person.isBanned && (
        <span className="ml-1.5 inline-block rounded-md bg-[#fbe7e3] px-2 py-px text-xs font-medium text-destructive">
          {t("users.banned")}
        </span>
      )}
    </>
  );
}

// Everyone with an account (admin-dashboard-flow 5.9, design A in
// docs/design/admin-stats-users.html): how many requests each sent and how
// many were refused, the often refused marked, and blocking or unblocking.
// A table on a computer, cards on a phone. Searching and the filter ask the
// server; 50 a page.
export function AdminUsersPage() {
  const { t, i18n } = useTranslation("admin");
  const wide = useMediaQuery("(min-width: 768px)");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const q = useDebouncedValue(search.trim(), 300);
  // The page belongs to one search and filter: changing either starts again at 1.
  const key = `${q}|${filter}`;
  const [paging, setPaging] = useState({ key, page: 1 });
  const page = paging.key === key ? paging.page : 1;
  const params: UserListParams = {
    ...(q && { q }),
    ...(filter === "banned" && { banned: true }),
    page,
  };
  const { data, dataUpdatedAt, isPending, isPlaceholderData, isError, refetch } =
    useAdminUsers(params);
  // People can leave a filtered list while the admin pages through it (an
  // unblocked account leaves "blocked"): past the last page, go to it.
  const lastPage =
    data && !isPlaceholderData ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : null;
  if (lastPage !== null && page > lastPage) setPaging({ key, page: lastPage });
  const [target, setTarget] = useState<AdminUser | null>(null);

  useEffect(() => {
    document.title = t("users.title");
    return () => {
      document.title = t("common:appName");
    };
  }, [t]);

  const users = data?.users ?? [];
  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const number = (n: number) => n.toLocaleString(i18n.language);
  const accounts = data?.accounts;
  const summary =
    accounts &&
    [
      t("users.summary", { count: accounts.total, total: number(accounts.total) }),
      ...(accounts.banned > 0 ? [t("users.summaryBanned", { total: number(accounts.banned) })] : []),
    ].join(" · ");
  const lastSeen = (person: AdminUser) =>
    lastLogin(person.lastLoginAt, dataUpdatedAt, t, i18n.language);
  const segment = (on: boolean) =>
    cn(
      "flex cursor-pointer items-center justify-center rounded-lg px-1 py-2 text-sm has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50 md:px-3.5 md:py-[7px] md:text-[13px]",
      on
        ? "bg-card font-semibold text-foreground shadow-[0_1px_2px_rgba(15,16,21,0.08)]"
        : "text-muted-foreground hover:text-foreground",
    );

  return (
    <div className="flex h-dvh flex-col bg-card">
      <AdminBar />
      <div className="relative min-h-0 flex-1 overflow-y-auto">
        <div className="grid content-start gap-3.5 p-4 md:gap-4 md:px-8 md:py-6">
          {/* On a phone the bar names the page. */}
          <div className="flex items-baseline gap-4 max-md:sr-only">
            <h1 className="text-xl font-semibold">{t("users.title")}</h1>
            {summary && <p className="text-[13px] text-muted-foreground tabular-nums">{summary}</p>}
          </div>

          <div className="grid gap-3.5 md:flex md:items-center md:gap-3">
            <label className="relative md:w-[360px]">
              <span className="sr-only">{t("users.search")}</span>
              <Search
                aria-hidden
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                maxLength={100}
                placeholder={t(wide ? "users.searchHint" : "users.searchHintShort")}
                className="h-10 w-full rounded-xl border border-input bg-card pr-3 pl-9 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              />
            </label>
            <fieldset className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
              <legend className="sr-only">{t("users.filter")}</legend>
              {FILTERS.map((value) => (
                <label key={value} className={segment(filter === value)}>
                  <input
                    type="radio"
                    name="users-filter"
                    value={value}
                    checked={filter === value}
                    onChange={() => setFilter(value)}
                    className="sr-only"
                  />
                  {t(`users.${value}`)}
                </label>
              ))}
            </fieldset>
            <p className="ml-auto text-[13px] text-muted-foreground max-md:hidden">
              {t("users.sortNote")}
            </p>
          </div>

          {isError && (
            <p
              role="alert"
              className="flex items-center gap-3 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive"
            >
              {t("users.error")}
              <Button
                variant="outline"
                size="sm"
                className="ml-auto"
                onClick={() => void refetch()}
              >
                {t("common:retry")}
              </Button>
            </p>
          )}

          {!isPending && !isError && users.length === 0 && (
            <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
              {t("users.empty")}
            </p>
          )}

          {users.length > 0 && (
            <>
              <table className="w-full text-sm tabular-nums max-md:hidden">
                <thead>
                  <tr className="border-b border-border text-left text-xs text-muted-foreground [&>th]:px-3 [&>th]:pb-2.5 [&>th]:font-medium">
                    <th>{t("users.cols.user")}</th>
                    <th>{t("users.cols.phone")}</th>
                    <th>{t("users.cols.requests")}</th>
                    <th>{t("users.cols.lastLogin")}</th>
                    <th>
                      <span className="sr-only">{t("users.ban")}</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((person) => {
                    const flagged = person.counts.rejected >= OFTEN_REFUSED;
                    return (
                      <tr
                        key={person.id}
                        className={cn(
                          "border-b border-border [&>td]:px-3 [&>td]:py-3.5",
                          flagged && !person.isBanned && "bg-warning",
                        )}
                      >
                        <td>
                          <span className="block font-medium">
                            {person.name}
                            <Badges person={person} />
                          </span>
                          <span className="text-[13px] text-muted-foreground">{person.email}</span>
                        </td>
                        <td>
                          {person.phone ? (
                            formatVnPhone(person.phone)
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>
                        <td>
                          {person.counts.total === 0 ? (
                            <span className="text-muted-foreground">{t("users.none")}</span>
                          ) : (
                            <>
                              {t("users.total", { count: person.counts.total })}
                              {" · "}
                              <span className={cn(flagged && "font-medium text-destructive")}>
                                {t("users.rejected", { count: person.counts.rejected })}
                              </span>
                              {person.counts.open > 0 && (
                                <span className="block text-[13px] text-muted-foreground">
                                  {t("users.open", { count: person.counts.open })}
                                </span>
                              )}
                            </>
                          )}
                        </td>
                        <td>{lastSeen(person)}</td>
                        <td className="text-right">
                          {person.role !== "admin" && (
                            <BanButton person={person} onClick={() => setTarget(person)} />
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              <ul className="grid gap-3.5 md:hidden">
                {users.map((person) => (
                  <li
                    key={person.id}
                    className={cn(
                      "grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 rounded-2xl border px-3.5 py-3 text-sm",
                      person.counts.rejected >= OFTEN_REFUSED && !person.isBanned
                        ? "border-transparent bg-warning"
                        : "border-border",
                    )}
                  >
                    <span className="font-medium">
                      {person.name}
                      <Badges person={person} />
                    </span>
                    {person.role !== "admin" && (
                      <BanButton
                        person={person}
                        onClick={() => setTarget(person)}
                        className="col-start-2 row-span-2 row-start-1"
                      />
                    )}
                    <span className="col-start-1 text-[13px] text-muted-foreground tabular-nums">
                      {[
                        t("users.total", { count: person.counts.total }),
                        t("users.rejected", { count: person.counts.rejected }),
                        lastSeen(person),
                      ].join(" · ")}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}

          {total > PAGE_SIZE && (
            <nav className="flex items-center justify-between gap-2 text-sm">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPaging({ key, page: page - 1 })}
              >
                {t("users.prev")}
              </Button>
              <span className="text-muted-foreground tabular-nums">
                {t("users.page", { page, pages })}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= pages}
                onClick={() => setPaging({ key, page: page + 1 })}
              >
                {t("users.next")}
              </Button>
            </nav>
          )}
        </div>
      </div>

      {target && (
        <BanUserDialog
          key={target.id}
          user={target}
          open
          onOpenChange={(open) => !open && setTarget(null)}
        />
      )}
    </div>
  );
}
