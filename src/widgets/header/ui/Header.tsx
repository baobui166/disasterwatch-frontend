import { CircleUser, Siren } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { useMe } from "@/entities/user";
import { LogoutButton } from "@/features/logout";
import { LanguageSwitcher } from "@/features/switch-language";
import { ROUTES } from "@/shared/config";
import { cn } from "@/shared/lib";
import { useUserId } from "@/shared/session";
import { buttonVariants } from "@/shared/ui";

// `floating`: the glass bar over the full-screen map (home page). Otherwise
// the sticky bar of the other pages. Same content in both.
export function Header({ floating = false }: { floating?: boolean }) {
  const { t } = useTranslation();
  const userId = useUserId();
  const { data } = useMe();

  return (
    <header
      className={cn(
        floating
          ? "glass absolute inset-x-3 top-3 z-[1000] rounded-[20px]"
          : "sticky top-0 z-10 border-b bg-background/95 backdrop-blur",
      )}
    >
      <div
        className={cn(
          "flex h-14 items-center gap-1.5 sm:gap-2",
          floating ? "pr-1.5 pl-4" : "mx-auto max-w-screen-md px-3 sm:px-4",
        )}
      >
        {/* min-w-0 + truncate: on a 360px phone the name gives way to the buttons. */}
        <Link
          to={ROUTES.home}
          className="mr-auto flex min-h-11 min-w-0 items-center gap-1.5 font-semibold"
        >
          {floating ? (
            <span
              className="truncate text-lg font-extrabold tracking-tight"
              aria-label={t("appName")}
            >
              Disaster<span className="text-primary">Watch</span>
            </span>
          ) : (
            <>
              <Siren aria-hidden className="size-5 shrink-0 text-primary" />
              <span className="truncate">{t("appName")}</span>
            </>
          )}
        </Link>
        <LanguageSwitcher short={floating} />
        {userId ? (
          <>
            <Link
              to={ROUTES.me}
              className={cn(buttonVariants({ variant: "ghost" }), "h-11 max-w-32")}
            >
              <CircleUser aria-hidden />
              <span className="sr-only sm:not-sr-only sm:truncate">
                {data?.user.user_name ?? t("nav.account")}
              </span>
            </Link>
            <LogoutButton />
          </>
        ) : (
          <Link to={ROUTES.login} className={cn(buttonVariants(), "h-11 px-3")}>
            {t("nav.login")}
          </Link>
        )}
      </div>
    </header>
  );
}
