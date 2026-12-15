import type { MouseEvent, ReactNode } from "react";
import { LifeBuoy, type LucideIcon, UserRound } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { initialOf, type User } from "@/entities/user";
import { LogoutButton } from "@/features/logout";
import { ROUTES } from "@/shared/config";
import { cn } from "@/shared/lib";

// "Security" is the password card further down this page: scroll to it and
// put the cursor in its first field.
const toPassword = (event: MouseEvent) => {
  event.preventDefault();
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  document.getElementById("password")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  document.getElementById("password-current")?.focus({ preventScroll: true });
};

const Count = ({ n }: { n: number }) =>
  n > 0 ? <span className="font-mono text-xs text-muted-foreground tabular-nums">{n}</span> : null;

function SideLink({
  icon: Icon,
  current = false,
  children,
  to,
}: {
  icon: LucideIcon;
  current?: boolean;
  children: ReactNode;
  to: string;
}) {
  const className = cn(
    "flex h-9 items-center gap-2.5 rounded-[8px] px-2 text-sm text-foreground/75 transition-colors outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring/40",
    current &&
      "bg-muted/60 font-medium text-foreground shadow-[inset_0_0_0_1px_rgb(15_16_21/0.08)]",
  );
  const icon = (
    <Icon
      aria-hidden
      strokeWidth={1.5}
      className={cn("size-4 shrink-0", current ? "text-primary" : "text-muted-foreground")}
    />
  );
  return (
    <Link to={to} aria-current={current ? "page" : undefined} className={className}>
      {icon}
      {children}
    </Link>
  );
}

// The account's own navigation on a tablet or a computer: who is signed in,
// the profile, their help requests, and signing out.
export function AccountSidebar({ user, openCount }: { user?: User; openCount: number }) {
  const { t } = useTranslation();
  return (
    // The white column runs the page's full height; the menu in it stays put
    // while the page scrolls.
    <div className="hidden w-56 shrink-0 border-r border-foreground/8 bg-card md:block xl:w-64">
      <nav
        aria-label={t("me.nav.label")}
        className="sticky top-16 flex h-[calc(100dvh-4rem)] flex-col px-3 pt-5 pb-4 xl:px-4 xl:pt-6"
      >
        <div className="flex items-center gap-2.5 border-b border-foreground/8 px-2 pb-4">
          <span
            aria-hidden
            className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-[15px] font-medium text-primary-foreground"
          >
            {user ? initialOf(user.name) : ""}
          </span>
          <div className="min-w-0">
            <div className="truncate text-sm leading-tight font-medium">{user?.name}</div>
            <div className="text-xs text-muted-foreground">{user && t(`me.role.${user.role}`)}</div>
          </div>
        </div>

        <div className="px-2 pt-6 pb-2 text-xs text-muted-foreground">{t("me.nav.account")}</div>
        <div className="grid gap-0.5">
          <SideLink icon={UserRound} to={ROUTES.me} current>
            {t("me.nav.profile")}
          </SideLink>
        </div>

        <div className="px-2 pt-6 pb-2 text-xs text-muted-foreground">{t("me.nav.support")}</div>
        <div className="grid gap-0.5">
          <SideLink icon={LifeBuoy} to={ROUTES.myRequests}>
            <span className="flex-1">{t("nav.myRequests")}</span>
            <Count n={openCount} />
          </SideLink>
        </div>

        <div className="mt-auto border-t border-foreground/8 pt-3">
          <LogoutButton className="h-9 w-full rounded-[8px] px-2 text-sm text-foreground/75 transition-colors outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring/40" />
        </div>
      </nav>
    </div>
  );
}

// The same places as underlined tabs on a phone, under the top bar.
export function AccountTabs({ openCount }: { openCount: number }) {
  const { t } = useTranslation();
  const tab =
    "flex h-11 items-center gap-1.5 border-b-2 text-sm font-medium whitespace-nowrap outline-none focus-visible:text-foreground";
  return (
    <nav
      aria-label={t("me.nav.label")}
      className="sticky top-14 z-10 flex gap-5 overflow-x-auto border-b border-foreground/8 bg-card px-4 md:hidden"
    >
      <Link
        to={ROUTES.me}
        aria-current="page"
        className={cn(tab, "border-primary text-foreground")}
      >
        {t("me.nav.profile")}
      </Link>
      <Link to={ROUTES.myRequests} className={cn(tab, "border-transparent text-muted-foreground")}>
        {t("me.nav.requests")}
        <Count n={openCount} />
      </Link>
      <a
        href="#password"
        onClick={toPassword}
        className={cn(tab, "border-transparent text-muted-foreground")}
      >
        {t("me.nav.security")}
      </a>
    </nav>
  );
}
