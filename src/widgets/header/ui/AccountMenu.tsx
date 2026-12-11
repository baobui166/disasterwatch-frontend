import { CircleUser, LayoutDashboard, LifeBuoy, UserRound } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { useMe } from "@/entities/user";
import { LogoutMenuItem } from "@/features/logout";
import { ROUTES } from "@/shared/config";
import { cn } from "@/shared/lib";

const words = (name: string) => name.normalize("NFC").trim().split(/\s+/).filter(Boolean);
const firstLetter = (word = "") => Array.from(word)[0]?.toUpperCase() ?? "";

// The letter in the picture: the first of the given name, which Vietnamese
// names put last ("Trần Thị Mai" is "M").
const initialOf = (name: string) => firstLetter(words(name).at(-1));

// Two letters, family and given name ("Trần Thu Trang" is "TT"), for the
// admin bar, where the name is written beside the picture.
const initialsOf = (name: string) => {
  const parts = words(name);
  return parts.length > 1 ? firstLetter(parts[0]) + firstLetter(parts.at(-1)) : firstLetter(parts[0]);
};

export const menuItemClass =
  "flex h-11 cursor-pointer items-center gap-2.5 rounded-xl px-2.5 text-sm outline-none select-none data-[highlighted]:bg-muted";

export const menuContentClass =
  "glass z-[1100] min-w-56 rounded-2xl bg-[var(--glass-solid)] p-1.5 text-foreground outline-none";

// What the account menu holds: who is signed in, the profile, their help
// requests, the dispatch board for an admin (unless already on its pages),
// and sign-out. Also the lower half of the admin bar's menu on a phone.
export function AccountMenuItems({ dispatchLink = true }: { dispatchLink?: boolean }) {
  const { t } = useTranslation();
  const { data } = useMe();
  const user = data?.user;
  return (
    <>
      {user && (
        <DropdownMenu.Label className="grid gap-0.5 px-2.5 pt-1.5 pb-2">
          <span className="truncate text-sm font-semibold">{user.name}</span>
          <span className="truncate text-xs text-muted-foreground">{user.email}</span>
        </DropdownMenu.Label>
      )}
      <DropdownMenu.Item asChild className={menuItemClass}>
        <Link to={ROUTES.me}>
          <UserRound aria-hidden className="size-4 text-muted-foreground" />
          {t("nav.profile")}
        </Link>
      </DropdownMenu.Item>
      <DropdownMenu.Item asChild className={menuItemClass}>
        <Link to={ROUTES.myRequests}>
          <LifeBuoy aria-hidden className="size-4 text-muted-foreground" />
          {t("nav.myRequests")}
        </Link>
      </DropdownMenu.Item>
      {dispatchLink && user?.role === "admin" && (
        <DropdownMenu.Item asChild className={menuItemClass}>
          <Link to={ROUTES.admin}>
            <LayoutDashboard aria-hidden className="size-4 text-muted-foreground" />
            {t("nav.dispatch")}
          </Link>
        </DropdownMenu.Item>
      )}
      <DropdownMenu.Separator className="mx-1 my-1 h-px bg-border" />
      <LogoutMenuItem />
    </>
  );
}

// The signed-in person in a header. In the map's header, a round picture with
// their initial; with `withName` (the admin bar), a grey picture with two
// letters and the name beside it, and no link to the admin pages it is on.
// Either opens the account menu.
// Radix gives it the keyboard (arrows, Enter, Escape) and the menu roles.
// `buttonClassName` fits the button to the bar it sits in.
export function AccountMenu({
  buttonClassName,
  withName = false,
}: {
  buttonClassName?: string;
  withName?: boolean;
}) {
  const { t } = useTranslation();
  const { data } = useMe();
  const user = data?.user;

  let face = <CircleUser aria-hidden className="size-5" />;
  if (user && withName) {
    face = (
      <>
        <span
          aria-hidden
          className="grid size-7 place-items-center rounded-full bg-muted text-xs font-semibold text-foreground"
        >
          {initialsOf(user.name)}
        </span>
        <span className="text-[13px] font-medium text-foreground">{user.name}</span>
      </>
    );
  } else if (user) {
    face = (
      <span
        aria-hidden
        className="grid size-8 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground"
      >
        {initialOf(user.name)}
      </span>
    );
  }

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger
        aria-label={user ? `${t("nav.account")}: ${user.name}` : t("nav.account")}
        className={cn(
          "flex shrink-0 items-center justify-center gap-2 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring",
          buttonClassName,
        )}
      >
        {face}
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={8} className={menuContentClass}>
          <AccountMenuItems dispatchLink={!withName} />
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
