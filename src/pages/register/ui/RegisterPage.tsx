import { useTranslation } from "react-i18next";
import { Link, useNavigate, useSearchParams } from "react-router";
import { RegisterForm } from "@/features/register";
import { ROUTES } from "@/shared/config";
import { safeReturnTo } from "@/shared/lib";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui";

export function RegisterPage() {
  const { t } = useTranslation("auth");
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const returnTo = params.get("returnTo");
  const toLogin = returnTo
    ? `${ROUTES.login}?returnTo=${encodeURIComponent(returnTo)}`
    : ROUTES.login;

  return (
    <Card className="mx-auto w-full max-w-sm">
      <CardHeader>
        <CardTitle>
          <h1 className="text-xl">{t("register.title")}</h1>
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4">
        <RegisterForm onSuccess={() => navigate(safeReturnTo(returnTo), { replace: true })} />
        <p className="text-center text-sm">
          {t("register.hasAccount")}{" "}
          <Link
            to={toLogin}
            className="font-medium text-primary underline-offset-2 hover:underline"
          >
            {t("register.toLogin")}
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
