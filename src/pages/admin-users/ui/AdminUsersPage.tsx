import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { type AdminUser, type UserListParams, useAdminUsers } from "@/entities/user";
import { BanUserDialog } from "@/features/ban-user";
import { cn, formatVnPhone, useDebouncedValue } from "@/shared/lib";
import { Button } from "@/shared/ui";
import { AdminBar } from "@/widgets/header";
import { lastLogin } from "./lastLogin";

const PAGE_SIZE = 50;
// From this many refused requests, a row is marked for a closer look.
const OFTEN_REFUSED = 3;
const FILTERS = ["all", "banned"] as const;

// Everyone with an account (admin-dashboard-flow 5.9): how many requests each
// sent and how many were refused, the often refused marked, and blocking or
// unblocking. Searching and the filter ask the server; 50 a page.
export function AdminUsersPage() {
  const { t, i18n } = useTranslation("admin");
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
  const segment = (on: boolean) =>
    cn(
      "flex h-9 cursor-pointer items-center rounded-lg px-3 text-sm font-medium has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50",
      on ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
    );

  return (
    <div className="flex h-dvh flex-col bg-background">
      <AdminBar />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto grid max-w-5xl gap-4 px-4 py-5 md:px-8 md:py-8">
          <div className="grid gap-1">
            <h1 className="text-2xl font-semibold tracking-tight">{t("users.title")}</h1>
            {data && (
              <p className="text-sm text-muted-foreground tabular-nums">
                {t("users.summary", { count: total })}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="relative min-w-0 flex-1 basis-64">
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
                placeholder={t("users.searchHint")}
                className="h-10 w-full rounded-xl border border-input bg-card pr-3 pl-9 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              />
            </label>
            <fieldset className="flex gap-1 rounded-xl bg-muted p-0.5">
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
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted-foreground max-md:sr-only">
                <tr className="[&>th]:px-3 [&>th]:pb-2 [&>th]:font-medium">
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
                        "border-t border-border max-md:grid max-md:grid-cols-[1fr_auto] max-md:gap-x-3 max-md:gap-y-1 max-md:py-3 [&>td]:px-3 md:[&>td]:py-3",
                        flagged && "bg-[#fdf3d0]",
                      )}
                    >
                      <td className="min-w-0">
                        <span className="flex flex-wrap items-center gap-1.5 font-medium">
                          {person.name}
                          {person.role === "admin" && (
                            <span className="rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                              {t("users.admin")}
                            </span>
                          )}
                          {person.isBanned && (
                            <span className="rounded-md bg-destructive/10 px-1.5 py-0.5 text-[11px] font-medium text-destructive">
                              {t("users.banned")}
                            </span>
                          )}
                        </span>
                        <span className="block truncate text-[13px] text-muted-foreground">
                          {person.email}
                        </span>
                      </td>
                      <td className="text-[13px] tabular-nums max-md:col-start-1">
                        {person.phone ? formatVnPhone(person.phone) : "—"}
                      </td>
                      <td className="text-[13px] tabular-nums max-md:col-start-1">
                        <span>{t("users.total", { count: person.counts.total })}</span>
                        {" · "}
                        <span
                          className={cn(
                            flagged ? "font-medium text-destructive" : "text-muted-foreground",
                          )}
                        >
                          {t("users.rejected", { count: person.counts.rejected })}
                        </span>
                        {person.counts.open > 0 && (
                          <span className="block text-muted-foreground">
                            {t("users.open", { count: person.counts.open })}
                          </span>
                        )}
                      </td>
                      <td className="text-[13px] text-muted-foreground tabular-nums max-md:col-start-1">
                        {lastLogin(person.lastLoginAt, dataUpdatedAt, t, i18n.language)}
                      </td>
                      <td className="text-right max-md:col-start-2 max-md:row-span-4 max-md:row-start-1 max-md:self-center">
                        {person.role !== "admin" && (
                          <Button
                            variant="outline"
                            size="sm"
                            className={cn(
                              "rounded-lg",
                              !person.isBanned && "text-destructive hover:text-destructive",
                            )}
                            onClick={() => setTarget(person)}
                          >
                            {t(person.isBanned ? "users.unban" : "users.ban")}
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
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
