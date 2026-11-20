import { useTranslation } from "react-i18next";
import { UserCard, useMe } from "@/entities/user";
import { errorMessage } from "@/shared/i18n";

// The protected sample page (behind RequireAuth): the signed-in user, read
// back from GET /auth/me. A template for the pages that need a session.
export function MePage() {
  const { t } = useTranslation();
  const { data, error, isPending } = useMe();

  return (
    <section className="grid gap-4">
      <h1 className="text-2xl font-bold">{t("me.title")}</h1>
      {data ? (
        <UserCard user={data.user} />
      ) : error ? (
        <p role="alert" className="text-destructive">
          {errorMessage(error)}
        </p>
      ) : (
        isPending && <p className="text-muted-foreground">{t("loading")}</p>
      )}
    </section>
  );
}
