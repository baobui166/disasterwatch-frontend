import { Menu } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { useTranslation } from "react-i18next";
import { Link, NavLink, useLocation } from "react-router";
import { ROUTES } from "@/shared/config";
import { cn } from "@/shared/lib";
import { AccountMenu, AccountMenuItems, menuContentClass, menuItemClass } from "./AccountMenu";

// The admin pages, in the bar's order. `title` is what a phone's bar calls the
// page: the dispatch board goes by the board's name, as in the design.
const PAGES = [
  { to: ROUTES.adminRequests, label: "nav.requests", title: "title" },
  { to: ROUTES.adminTeams, label: "nav.teams", title: "nav.teams" },
  { to: ROUTES.adminStats, label: "nav.stats", title: "nav.stats" },
  { to: ROUTES.adminUsers, label: "nav.users", title: "nav.users" },
] as const;

// The bar over the admin pages: a glass bar floating a little off the page's
// edges (docs/design/admin-header-options.html, option 4). On a computer: the
// product, the admin pages, whatever the page puts on the right (live state,
// sound), and who is signed in. On a phone: a menu button with the pages and
// the account, the page's name, and the page's own things. It stays in the
// page's flow, so nothing scrolls under it.
export function AdminBar({ children }: { children?: React.ReactNode }) {
  const { t } = useTranslation("admin");
  const { pathname } = useLocation();
  const current = PAGES.find((page) => pathname.startsWith(page.to));
  const tab = ({ isActive }: { isActive: boolean }) =>
    cn(
      "flex h-9 items-center rounded-lg px-3 text-sm font-medium whitespace-nowrap transition-colors",
      isActive ? "bg-[#f4f5f2] text-foreground" : "text-muted-foreground hover:text-foreground",
    );

  return (
    <header className="z-20 shrink-0 px-2.5 pt-2 md:px-4 md:pt-3">
      <div className="glass flex h-13 items-center gap-2 rounded-2xl pr-4 pl-1.5 md:h-14 md:gap-6 md:px-5">
        <DropdownMenu.Root modal={false}>
          <DropdownMenu.Trigger
            aria-label={t("nav.menu")}
            className="grid size-10 shrink-0 place-items-center rounded-full outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring md:hidden"
          >
            <Menu aria-hidden className="size-5" />
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content align="start" sideOffset={8} className={menuContentClass}>
              {PAGES.map((page) => (
                <DropdownMenu.Item key={page.to} asChild>
                  <Link
                    to={page.to}
                    aria-current={current === page ? "page" : undefined}
                    className={cn(menuItemClass, current === page && "font-semibold")}
                  >
                    {t(page.label)}
                  </Link>
                </DropdownMenu.Item>
              ))}
              <DropdownMenu.Separator className="mx-1 my-1 h-px bg-border" />
              <AccountMenuItems dispatchLink={false} />
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
        <span className="min-w-0 flex-1 truncate text-base font-semibold md:hidden">
          {current ? t(current.title) : t("title")}
        </span>

        <Link
          to={ROUTES.home}
          className="flex min-h-11 shrink-0 items-center gap-3 font-semibold tracking-tight max-md:hidden"
          aria-label={t("common:appName")}
        >
          <span className="text-[17px]">DisasterWatch</span>
          <span className="border-l border-border pl-3 text-sm font-medium tracking-normal text-muted-foreground max-xl:hidden">
            {t("title")}
          </span>
        </Link>
        <nav aria-label={t("nav.label")} className="flex min-w-0 gap-1 max-md:hidden">
          {PAGES.map((page) => (
            <NavLink key={page.to} to={page.to} className={tab}>
              {t(page.label)}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-1 text-[13px] text-muted-foreground md:ml-auto md:gap-5">
          {children}
          <AccountMenu
            withName
            buttonClassName="h-11 pr-1 max-md:hidden max-xl:[&>span+span]:hidden"
          />
        </div>
      </div>
    </header>
  );
}
