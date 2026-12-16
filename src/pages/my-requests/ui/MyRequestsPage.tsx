import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, LifeBuoy } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useLocation, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import {
  type HelpRequest,
  isOpen,
  useLiveMyRequests,
  useMyRequests,
  useOutbox,
} from "@/entities/help-request";
import { ROUTES } from "@/shared/config";
import { errorMessage } from "@/shared/i18n";
import { cn, useDocumentTitle, useMediaQuery } from "@/shared/lib";
import { useUserId } from "@/shared/session";
import { buttonVariants } from "@/shared/ui";
import { OfflineBanner } from "@/widgets/offline-banner";
import { QueuedCard } from "./QueuedCard";
import { RequestCard } from "./RequestCard";
import { RequestDetail } from "./RequestDetail";

// The app's one layout switch, as on the map pages.
const WIDE = "(min-width: 80rem)";
// Narrower than a wide screen (a tablet, a phone on its side), the phone
// layout stands in one centred column of this width, as in the design.
const COLUMN = "mx-auto w-full max-w-[600px] xl:max-w-none";
// How long a card stays tinted after its status changed.
const FLASH_MS = 4000;

const newButton = cn(buttonVariants(), "h-12 rounded-xl text-[15px] font-medium");

// "My requests" (docs/design/my-requests.html, option A): cards with a bar
// of the three stages, open ones first; a card opens the request in full,
// with a timeline of its changes. On a phone the list and one request take
// turns on the screen (`/requests`, `/requests/:requestId`); on a wide
// screen the list stays on the left and the request shows on the right.
// When a coordinator changes a request, a notice says so and its card is
// tinted for a moment.
export function MyRequestsPage() {
  const { t } = useTranslation("request");
  useDocumentTitle(t("mine.title"));
  const wide = useMediaQuery(WIDE);
  const { requestId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const mine = useMyRequests();
  const userId = useUserId();
  const queued = useOutbox(userId);

  const [flashId, setFlashId] = useState<string | null>(null);
  useEffect(() => {
    if (!flashId) return;
    const timer = setTimeout(() => setFlashId(null), FLASH_MS);
    return () => clearTimeout(timer);
  }, [flashId]);

  // One notice per request and status, whether the change came from the
  // server or from this tab's own cancel, whichever is first.
  const notify = useCallback(
    (request: HelpRequest) => {
      toast(
        t("mine.changed", {
          category: t(`category.${request.category}`),
          status: t(`status.${request.status}`),
        }),
        {
          id: `${request.id}:${request.status}`,
          description: request.rejectReason
            ? t(`reason.${request.rejectReason}`)
            : request.team
              ? t("mine.teamWillCall", { team: request.team.name })
              : undefined,
        },
      );
      setFlashId(request.id);
    },
    [t],
  );
  useLiveMyRequests(notify);

  const requests = mine.data?.requests ?? [];
  const open = requests.filter(isOpen);
  const closed = requests.filter((r) => !isOpen(r));
  const ordered = [...open, ...closed];
  const selected = requestId ? requests.find((r) => r.id === requestId) : undefined;
  const showDetail = wide || requestId !== undefined;
  const showList = wide || requestId === undefined;

  // Nothing to show yet: loading, or it failed with no copy on the device.
  const failed = mine.isError && !mine.data;
  const waiting = (mine.isPending || failed) && (
    <p role={failed ? "alert" : "status"} className="text-sm text-muted-foreground">
      {failed ? errorMessage(mine.error) : t("loading")}
    </p>
  );
  // A copy saved earlier, the refresh failed (offline): shown, said to be old.
  const stale = mine.isError && mine.data && (
    <p role="alert" className="text-sm text-muted-foreground">
      {errorMessage(mine.error)}
    </p>
  );
  const groups = [
    { key: "open", items: open },
    { key: "closed", items: closed },
  ] as const;

  // Requests still on this device, above everything the server has: they
  // show even when the server cannot be reached.
  const waitingHere = userId && queued.length > 0 && (
    <section aria-labelledby="requests-queued" className="grid gap-2">
      <h2 id="requests-queued" className="text-[13px] text-muted-foreground">
        {t("mine.waiting")}
      </h2>
      {queued.map((item) => (
        <QueuedCard key={item.clientRequestId} item={item} userId={userId} />
      ))}
    </section>
  );

  let list: React.ReactNode;
  if (waiting && !waitingHere) {
    list = <div className={cn(COLUMN, "px-4 py-6 xl:px-5")}>{waiting}</div>;
  } else if (requests.length === 0 && !waitingHere) {
    list = <Empty />;
  } else {
    list = (
      <div className={cn(COLUMN, "grid gap-2 px-4 pt-4 pb-24 md:pt-6 xl:px-5 xl:pt-5")}>
        {stale}
        {waitingHere}
        {waiting && <div className="pt-4">{waiting}</div>}
        {groups.map(
          ({ key, items }) =>
            items.length > 0 && (
              <section
                key={key}
                aria-labelledby={`requests-${key}`}
                className="grid gap-2 not-first:pt-4"
              >
                <h2 id={`requests-${key}`} className="text-[13px] text-muted-foreground">
                  {t(`mine.${key}`)}
                </h2>
                {items.map((request) => (
                  <RequestCard
                    key={request.id}
                    request={request}
                    selected={wide && request.id === selected?.id}
                    // On a wide screen the list and the request share the
                    // screen: choosing another is not a new page to go back to.
                    replace={wide}
                    flash={request.id === flashId}
                  />
                ))}
              </section>
            ),
        )}
      </div>
    );
  }

  let detail: React.ReactNode = null;
  if (waiting) {
    detail = !wide && waiting;
  } else if (selected) {
    detail = <RequestDetail request={selected} onCancelled={notify} />;
  } else if (requestId && mine.data) {
    detail = (
      <div className="grid justify-items-start gap-3">
        <p role="alert" className="text-[15px]">
          {t("mine.notFound")}
        </p>
        <Link to={ROUTES.myRequests} className="text-sm font-medium text-primary hover:underline">
          {t("mine.backToList")}
        </Link>
      </div>
    );
  }

  // A wide screen always shows one request: the first, until another is
  // chosen. Its id goes in the address, so the choice holds while the list
  // reorders under it.
  if (wide && !requestId && ordered[0]) {
    return <Navigate to={`${ROUTES.myRequests}/${ordered[0].id}`} replace />;
  }

  // Back goes to the page before, wherever that was (the account page, the
  // map, the list). Opened straight from a link, with nothing before it in
  // the app, it goes to the list on a phone showing one request, else home.
  const canGoBack = location.key !== "default";
  const backTo = !wide && requestId ? ROUTES.myRequests : ROUTES.home;
  const hasList = requests.length > 0 || queued.length > 0;

  return (
    <div className="flex h-dvh flex-col bg-card">
      <header className="shrink-0 border-b border-border">
        <div className="mx-auto flex h-14 w-full max-w-[616px] items-center gap-1 pr-4 pl-1.5 md:pr-2 md:pl-0 xl:h-16 xl:max-w-none xl:pr-6 xl:pl-4">
          <Link
            to={backTo}
            onClick={(event) => {
              if (!canGoBack) return;
              event.preventDefault();
              void navigate(-1);
            }}
            aria-label={
              canGoBack ? t("mine.back") : backTo === ROUTES.home ? t("back") : t("mine.backToList")
            }
            className="grid size-11 place-items-center rounded-full hover:bg-muted"
          >
            <ChevronLeft aria-hidden className="size-5" />
          </Link>
          <h1 className="flex-1 truncate text-[17px] font-semibold">{t("mine.title")}</h1>
          {requests.length > 0 && (
            <span className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
              <span aria-hidden className="size-2 rounded-full bg-primary" />
              {t("mine.live")}
            </span>
          )}
        </div>
      </header>
      <OfflineBanner className="mx-auto my-2 shrink-0" />

      <main
        className={cn(
          "relative min-h-0 flex-1",
          wide && "grid grid-cols-[440px_1fr] bg-background",
        )}
      >
        {showList && (
          <div className={cn("relative h-full min-h-0", wide && "border-r border-border bg-card")}>
            <div className="relative h-full overflow-y-auto">{list}</div>
            {hasList && (
              <Link
                to={ROUTES.newRequest}
                className={cn(
                  newButton,
                  "absolute inset-x-4 bottom-4 mx-auto max-w-[568px] xl:inset-x-5 xl:bottom-5 xl:max-w-none",
                )}
              >
                <LifeBuoy aria-hidden className="size-[18px]" />
                {t("mine.new")}
              </Link>
            )}
          </div>
        )}
        {showDetail && detail && (
          <div className="relative h-full min-h-0 overflow-y-auto">
            <div className="mx-auto max-w-[600px] px-4 pt-5 pb-10 md:pt-6 xl:mx-0 xl:max-w-[640px] xl:px-10 xl:pt-7">
              {detail}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

// No request sent yet: say what this page is for and offer the first one.
function Empty() {
  const { t } = useTranslation("request");
  return (
    <div className="grid justify-items-center gap-3 px-6 pt-24 text-center">
      <LifeBuoy aria-hidden className="size-8 text-muted-foreground" strokeWidth={1.5} />
      <h2 className="text-xl font-semibold">{t("mine.empty.title")}</h2>
      <p className="mb-2 max-w-sm text-sm text-muted-foreground">{t("mine.empty.body")}</p>
      <Link to={ROUTES.newRequest} className={cn(newButton, "px-5")}>
        {t("mine.empty.action")}
      </Link>
    </div>
  );
}
