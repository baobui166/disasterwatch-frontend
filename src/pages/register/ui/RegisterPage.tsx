import { useTranslation } from "react-i18next";
import { Link, useNavigate, useSearchParams } from "react-router";
import { RegisterForm } from "@/features/register";
import { ROUTES } from "@/shared/config";
import { safeReturnTo, useDocumentTitle } from "@/shared/lib";
import { AuthHeading } from "@/widgets/auth-shell";

export function RegisterPage() {
  const { t } = useTranslation("auth");
  useDocumentTitle(t("register.title"));
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const returnTo = params.get("returnTo");
  const toLogin = returnTo
    ? `${ROUTES.login}?returnTo=${encodeURIComponent(returnTo)}`
    : ROUTES.login;

  return (
    <>
      <AuthHeading
        greeting={t("register.welcome")}
        title={t("register.title")}
        subtitle={t("register.subtitle")}
      />
      <RegisterForm onSuccess={() => navigate(safeReturnTo(returnTo), { replace: true })} />
      <p className="text-center text-sm text-muted-foreground">
        {t("register.hasAccount")}{" "}
        <Link
          to={toLogin}
          className="font-semibold text-foreground underline underline-offset-3 hover:no-underline"
        >
          {t("register.toLogin")}
        </Link>
      </p>
    </>
  );
}
