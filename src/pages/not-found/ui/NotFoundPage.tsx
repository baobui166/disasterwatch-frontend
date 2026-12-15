import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { ROUTES } from "@/shared/config";
import { cn, useDocumentTitle } from "@/shared/lib";
import { buttonVariants } from "@/shared/ui";

export function NotFoundPage() {
  const { t } = useTranslation();
  useDocumentTitle(t("notFound.title"));
  return (
    <section className="grid justify-items-start gap-4">
      <h1 className="text-2xl font-bold">{t("notFound.title")}</h1>
      <Link to={ROUTES.home} className={cn(buttonVariants(), "h-11")}>
        {t("notFound.back")}
      </Link>
    </section>
  );
}
