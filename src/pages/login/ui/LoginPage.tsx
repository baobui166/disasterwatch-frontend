import { useTranslation } from "react-i18next";
import { Link, useNavigate, useSearchParams } from "react-router";
import { LoginForm } from "@/features/login";
import { ROUTES } from "@/shared/config";
import { safeReturnTo } from "@/shared/lib";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui";

export function LoginPage() {
  const { t } = useTranslation("auth");
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const returnTo = params.get("returnTo");
  // Going to sign-up keeps the destination, so the person still ends up there.
  const toRegister = returnTo
    ? `${ROUTES.register}?returnTo=${encodeURIComponent(returnTo)}`
    : ROUTES.register;

  return (
    <Card className="mx-auto w-full max-w-sm">
      <CardHeader>
        <CardTitle>
          <h1 className="text-xl">{t("login.title")}</h1>
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4">
        <LoginForm onSuccess={() => navigate(safeReturnTo(returnTo), { replace: true })} />
        <p className="text-center text-sm">
          {t("login.noAccount")}{" "}
          <Link
            to={toRegister}
            className="font-medium text-primary underline-offset-2 hover:underline"
          >
            {t("login.toRegister")}
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
