import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { isOpen, useMyRequests } from "@/entities/help-request";
import { useMe } from "@/entities/user";
import { EditProfileForm } from "@/features/edit-profile";
import { SosButton } from "@/features/emergency-call";
import { LogoutButton } from "@/features/logout";
import { LanguageSwitcher } from "@/features/switch-language";
import { ROUTES } from "@/shared/config";
import { errorMessage } from "@/shared/i18n";
import { useDocumentTitle } from "@/shared/lib";
import { AccountMenu } from "@/widgets/header";
import { OfflineBanner } from "@/widgets/offline-banner";
import { AccountSidebar, AccountTabs } from "./AccountNav";
import { DispatchPreview } from "./DispatchPreview";
import { InstallHint } from "./InstallHint";
import { RecentRequests } from "./RecentRequests";

// The account page (docs/design/me-page-v5.html): the name and phone number
// the rescue teams call back, the password, how a dispatcher sees the
// person's requests, and the latest of them. Full screen with its own bar:
// a side menu from a tablet up, tabs on a phone, and on a computer a right
// column for the dispatcher's card.
export function MePage() {
  const { t } = useTranslation();
  useDocumentTitle(t("nav.account"));
  const me = useMe();
  const mine = useMyRequests();
  const user = me.data?.user;
  const requests = [...(mine.data?.requests ?? [])].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
  const openCount = requests.filter(isOpen).length;

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b border-foreground/8 bg-card px-4 md:h-16 md:px-6 xl:px-7">
        <Link
          to={ROUTES.home}
          aria-label={t("appName")}
          className="mr-auto text-[17px] font-semibold tracking-[-0.01em]"
        >
          Disaster<span className="text-primary">Watch</span>
        </Link>
        <SosButton pill />
        <LanguageSwitcher
          short
          className="h-9 border border-foreground/14 bg-card pr-2.5 pl-3 text-[13px] font-medium"
        />
        {/* From a tablet up the side menu already shows who is signed in. */}
        <AccountMenu buttonClassName="size-9 md:hidden" />
      </header>
      <AccountTabs openCount={openCount} />
      <OfflineBanner className="mx-auto mt-3" />

      <div className="flex flex-1">
        <AccountSidebar user={user} openCount={openCount} />
        <main className="min-w-0 flex-1 px-4 pt-4 pb-8 md:px-8 md:pt-8 md:pb-10 xl:px-12 xl:pt-10 xl:pb-12">
          <div className="grid max-w-[1280px] content-start gap-4 md:gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
            <div className="xl:col-span-2">
              <h1 className="text-2xl leading-tight font-medium tracking-[-0.01em] md:text-[28px]">
                {t("me.title")}
              </h1>
              <p className="mt-1 text-sm text-foreground/75">{t("me.subtitle")}</p>
            </div>

            {user ? (
              <>
                <EditProfileForm user={user} />
                <div className="grid content-start">
                  <DispatchPreview user={user} latest={requests[0]} />
                </div>
                <RecentRequests requests={requests} />
              </>
            ) : (
              <p
                role={me.isError ? "alert" : "status"}
                className={me.isError ? "text-destructive" : "text-muted-foreground"}
              >
                {me.isError ? errorMessage(me.error) : t("loading")}
              </p>
            )}

            <InstallHint className="xl:col-span-2" />
            <LogoutButton className="h-11 px-1 font-medium text-foreground/75 md:hidden" />
          </div>
        </main>
      </div>
    </div>
  );
}
