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

// The round buttons of the floating bar (docs/design/style-preview.html): a
// lighter pane inside the phone's clear glass bar, clear glass of their own on
// a wide screen (docs/design/header-glass.html).
const roundButton =
  "flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full text-[13px] font-semibold max-md:glass-clear-pane md:glass-clear md:h-11";

// `floating`: over the full-screen map (home page). On a phone a glass bar;
// on a wide screen, as in the reference's desktop, no bar: the name sits on
// the map and each button is its own glass pill. Otherwise the sticky bar of
// the other pages. Same content in all of them.
export function Header({ floating = false }: { floating?: boolean }) {
  const { t } = useTranslation();
  const userId = useUserId();
  const { data } = useMe();

  return (
    <header
      className={cn(
        floating
          ? "absolute inset-x-3 top-3 z-[1000] rounded-[20px] max-md:glass-clear md:pointer-events-none md:inset-x-5 md:top-4"
          : "sticky top-0 z-10 border-b bg-background/95 backdrop-blur",
      )}
    >
      <div
        className={cn(
          "flex h-14 items-center gap-1.5 sm:gap-2",
          // Without a bar on a wide screen, the map between the buttons stays draggable.
          floating
            ? "pr-2 pl-4 md:pointer-events-none md:gap-2 md:px-0 md:[&>*]:pointer-events-auto"
            : "mx-auto max-w-screen-md px-3 sm:px-4",
        )}
      >
        {/* min-w-0 + truncate: on a 360px phone the name gives way to the buttons. */}
        <Link
          to={ROUTES.home}
          className="mr-auto flex min-h-11 min-w-0 items-center gap-1.5 font-semibold"
        >
          {floating ? (
            <span
              className="truncate text-[17px] font-extrabold tracking-tight md:text-[22px]"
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
              className={
                floating
                  ? cn(roundButton, "w-10 sm:w-auto sm:px-3")
                  : cn(buttonVariants({ variant: "ghost" }), "h-11 max-w-32")
              }
            >
              <CircleUser aria-hidden className="size-5" />
              <span className="sr-only sm:not-sr-only sm:max-w-32 sm:truncate">
                {data?.user.user_name ?? t("nav.account")}
              </span>
            </Link>
            <LogoutButton
              className={floating ? cn(roundButton, "w-10 sm:w-auto sm:px-3") : undefined}
            />
          </>
        ) : (
          <Link
            to={ROUTES.login}
            className={floating ? cn(roundButton, "px-3.5") : cn(buttonVariants(), "h-11 px-3")}
          >
            {t("nav.login")}
          </Link>
        )}
      </div>
    </header>
  );
}
