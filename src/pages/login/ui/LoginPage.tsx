import { useTranslation } from "react-i18next";
import { Link, useNavigate, useSearchParams } from "react-router";
import { LoginForm } from "@/features/login";
import { ROUTES } from "@/shared/config";
import { safeReturnTo, useDocumentTitle } from "@/shared/lib";
import { AuthHeading } from "@/widgets/auth-shell";

export function LoginPage() {
  const { t } = useTranslation("auth");
  useDocumentTitle(t("login.title"));
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const returnTo = params.get("returnTo");
  // Going to sign-up keeps the destination, so the person still ends up there.
  const toRegister = returnTo
    ? `${ROUTES.register}?returnTo=${encodeURIComponent(returnTo)}`
    : ROUTES.register;

  return (
    <>
      <AuthHeading
        greeting={t("login.welcome")}
        title={t("login.title")}
        subtitle={t("login.subtitle")}
      />
      <LoginForm onSuccess={() => navigate(safeReturnTo(returnTo), { replace: true })} />
      <p className="text-center text-sm text-muted-foreground">
        {t("login.noAccount")}{" "}
        <Link
          to={toRegister}
          className="font-semibold text-foreground underline underline-offset-3 hover:no-underline"
        >
          {t("login.toRegister")}
        </Link>
      </p>
    </>
  );
}
