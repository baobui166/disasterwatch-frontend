import { Siren } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, NavLink } from "react-router";
import { ROUTES } from "@/shared/config";
import { cn } from "@/shared/lib";
import { AccountMenu } from "./AccountMenu";

// The bar over the admin pages: the product, the admin pages (scrolled
// sideways on a phone), whatever the page puts on the right (live state,
// sound), and who is signed in.
export function AdminBar({ children }: { children?: React.ReactNode }) {
  const { t } = useTranslation("admin");
  const tab = ({ isActive }: { isActive: boolean }) =>
    cn(
      "flex h-9 items-center rounded-lg px-3 text-sm font-medium whitespace-nowrap transition-colors",
      isActive ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground",
    );

  return (
    <header className="z-20 flex h-14 shrink-0 items-center gap-2 border-b border-border bg-card px-3 md:gap-6 md:px-5">
      <Link
        to={ROUTES.home}
        className="flex min-h-11 shrink-0 items-center gap-3 font-semibold tracking-tight"
        aria-label={t("common:appName")}
      >
        <Siren aria-hidden className="size-5 text-primary md:hidden" />
        <span className="text-[17px] max-md:hidden">DisasterWatch</span>
        <span className="border-l border-border pl-3 text-sm font-medium tracking-normal text-muted-foreground max-lg:hidden">
          {t("title")}
        </span>
      </Link>
      <nav aria-label={t("nav.label")} className="flex min-w-0 gap-1 overflow-x-auto">
        <NavLink to={ROUTES.adminRequests} className={tab}>
          {t("nav.requests")}
        </NavLink>
        <NavLink to={ROUTES.adminTeams} className={tab}>
          {t("nav.teams")}
        </NavLink>
        <NavLink to={ROUTES.adminStats} className={tab}>
          {t("nav.stats")}
        </NavLink>
        <NavLink to={ROUTES.adminUsers} className={tab}>
          {t("nav.users")}
        </NavLink>
      </nav>
      <div className="ml-auto flex items-center gap-1 text-[13px] text-muted-foreground md:gap-4">
        {children}
        <AccountMenu buttonClassName="size-11 hover:bg-muted" />
      </div>
    </header>
  );
}
