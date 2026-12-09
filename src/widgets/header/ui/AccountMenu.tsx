import { CircleUser, LayoutDashboard, LifeBuoy, UserRound } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { useMe } from "@/entities/user";
import { LogoutMenuItem } from "@/features/logout";
import { ROUTES } from "@/shared/config";
import { cn } from "@/shared/lib";

// The letter in the picture: the first of the given name, which Vietnamese
// names put last ("Trần Thị Mai" is "M").
const initialOf = (name: string) => {
  const given = name.trim().split(/\s+/).at(-1) ?? "";
  return Array.from(given.normalize("NFC"))[0]?.toUpperCase() ?? "";
};

const item =
  "flex h-11 cursor-pointer items-center gap-2.5 rounded-xl px-2.5 text-sm outline-none select-none data-[highlighted]:bg-muted";

// The signed-in person in the header: only a round picture with their
// initial. It opens a menu with who is signed in, the profile, their help
// requests, the dispatch board for an admin, and sign-out.
// Radix gives it the keyboard (arrows, Enter, Escape) and the menu roles.
// `buttonClassName` fits the picture to the bar it sits in.
export function AccountMenu({ buttonClassName }: { buttonClassName?: string }) {
  const { t } = useTranslation();
  const { data } = useMe();
  const user = data?.user;
  const initial = user ? initialOf(user.name) : "";

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger
        aria-label={user ? `${t("nav.account")}: ${user.name}` : t("nav.account")}
        className={cn(
          "grid shrink-0 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring",
          buttonClassName,
        )}
      >
        {initial ? (
          <span
            aria-hidden
            className="grid size-8 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground"
          >
            {initial}
          </span>
        ) : (
          <CircleUser aria-hidden className="size-5" />
        )}
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="glass z-[1100] min-w-56 rounded-2xl bg-[var(--glass-solid)] p-1.5 text-foreground outline-none"
        >
          {user && (
            <DropdownMenu.Label className="grid gap-0.5 px-2.5 pt-1.5 pb-2">
              <span className="truncate text-sm font-semibold">{user.name}</span>
              <span className="truncate text-xs text-muted-foreground">{user.email}</span>
            </DropdownMenu.Label>
          )}
          <DropdownMenu.Item asChild className={item}>
            <Link to={ROUTES.me}>
              <UserRound aria-hidden className="size-4 text-muted-foreground" />
              {t("nav.profile")}
            </Link>
          </DropdownMenu.Item>
          <DropdownMenu.Item asChild className={item}>
            <Link to={ROUTES.myRequests}>
              <LifeBuoy aria-hidden className="size-4 text-muted-foreground" />
              {t("nav.myRequests")}
            </Link>
          </DropdownMenu.Item>
          {user?.role === "admin" && (
            <DropdownMenu.Item asChild className={item}>
              <Link to={ROUTES.admin}>
                <LayoutDashboard aria-hidden className="size-4 text-muted-foreground" />
                {t("nav.dispatch")}
              </Link>
            </DropdownMenu.Item>
          )}
          <DropdownMenu.Separator className="mx-1 my-1 h-px bg-border" />
          <LogoutMenuItem />
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
