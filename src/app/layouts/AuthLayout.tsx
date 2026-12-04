import { useTranslation } from "react-i18next";
import { Outlet, useNavigation } from "react-router";
import { LanguageSwitcher } from "@/features/switch-language";
import { Disclaimer } from "@/shared/ui";
import { AuthPanel } from "@/widgets/auth-shell";

// Sign-in and sign-up (docs/design/login-options.html, 2B): the Viet Nam
// panel, then the page on white. On a phone the white sheet rises over the
// panel's lower edge; on a wide screen the two halves sit side by side. The
// required disclaimer, with the emergency numbers, closes the page, so no one
// in danger is held up by a form.
export function AuthLayout() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  return (
    <div className="min-h-dvh bg-card md:grid md:grid-cols-[1.15fr_1fr]">
      <AuthPanel />
      <main className="relative -mt-6 flex flex-col gap-4 rounded-t-3xl bg-card px-5 pt-4 pb-4 md:mt-0 md:min-h-dvh md:rounded-none md:px-12 md:py-7 lg:px-[72px]">
        {navigation.state === "loading" && (
          <p role="status" className="sr-only">
            {t("loading")}
          </p>
        )}
        <div className="flex justify-end">
          <LanguageSwitcher />
        </div>
        <div className="mx-auto grid w-full max-w-[380px] gap-5 md:my-auto">
          <Outlet />
        </div>
        <Disclaimer compact className="mx-auto w-full max-w-[380px] border-t pt-3" />
      </main>
    </div>
  );
}
