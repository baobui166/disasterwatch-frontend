import { useTranslation } from "react-i18next";
import { Outlet, useNavigation } from "react-router";
import { Footer } from "@/widgets/footer";
import { Header } from "@/widgets/header";
import { OfflineBanner } from "@/widgets/offline-banner";

// Every page: header, the page, then the disclaimer footer (required on
// every page). Pages are narrow by default; a page that needs the width,
// like the map, can widen itself.
export function MainLayout() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  return (
    <div className="flex min-h-dvh flex-col">
      <Header />
      <OfflineBanner className="mx-auto mt-3" />
      <main className="mx-auto w-full max-w-screen-md flex-1 px-4 py-6">
        {navigation.state === "loading" && (
          <p role="status" className="sr-only">
            {t("loading")}
          </p>
        )}
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
