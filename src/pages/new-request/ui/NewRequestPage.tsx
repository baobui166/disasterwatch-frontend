import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronLeft, LocateFixed, MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router";
import { isOpen, type OutboxItem, useMyRequests, useOutbox } from "@/entities/help-request";
import { useMe } from "@/entities/user";
import { useUserLocation } from "@/features/locate-user";
import { type FormOutcome, HelpRequestForm, readDraft } from "@/features/send-help-request";
import { ROUTES } from "@/shared/config";
import { cn, useDocumentTitle, useMediaQuery, useOnline } from "@/shared/lib";
import { useUserId } from "@/shared/session";
import { Button, Disclaimer } from "@/shared/ui";
import { OfflineBanner } from "@/widgets/offline-banner";
import { formatCoords, type Inset, type LatLng, NO_INSET, sameInset } from "../lib/pin";
import { CallNow, LimitReached, Queued, Sent } from "./Outcome";
import { PIN_ZOOM, PinMap, type PinMapHandle } from "./PinMap";

// The app's one layout switch, as on the home page.
const WIDE = "(min-width: 80rem)";
// Closer than this, a pin is on a street; further out it could be anywhere.
const MIN_PIN_ZOOM = 15;
// Room between a panel and the pin's area.
const GAP = 8;

type Outcome =
  | { kind: "sent"; phone: string }
  | { kind: "limit"; limit: number }
  | { kind: "queued"; item: OutboxItem }
  | null;

// Sending a help request (docs/design/sos-form.html, option C): the map
// fills the screen with a pin in the middle. On a phone a bottom sheet first
// asks whether the pin is on the right place, then rises to hold the form
// while the map, still showing the pin, shrinks above it. On a wide screen the
// sheet is a card on the left and the map with its pin takes the rest.
// `?edit=<id>` opens the form on a request still waiting on the device; a new
// id starts the page afresh.
export function NewRequestPage() {
  const [params] = useSearchParams();
  const editId = params.get("edit");
  return <NewRequest key={editId ?? ""} editId={editId} />;
}

function NewRequest({ editId }: { editId: string | null }) {
  const { t } = useTranslation("request");
  useDocumentTitle(t("title"));
  const wide = useMediaQuery(WIDE);
  const userId = useUserId();
  const online = useOnline();
  const me = useMe();
  const mine = useMyRequests();
  const queued = useOutbox(userId);
  const location = useUserLocation({ precise: true });

  // Only a request never tried can still be changed: one that was tried may
  // already be with the coordinators.
  const [editing] = useState(() =>
    queued.find((i) => i.clientRequestId === editId && i.attempts === 0 && !i.cancelRequested),
  );
  const [step, setStep] = useState<"pin" | "form">(editing ? "form" : "pin");
  const [pin, setPin] = useState<{ place: LatLng; zoom: number } | null>(null);
  const [outcome, setOutcome] = useState<Outcome>(null);

  // --- The map and where the pin stands ------------------------------------
  const mapRef = useRef<PinMapHandle>(null);
  const mainRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const inset = useInset(mainRef, barRef, panelRef, wide);

  // Until the person drags the map, their location (once known) moves it.
  const dragged = useRef(false);
  const goToMine = useRef(false);
  useEffect(() => {
    if (!location.position) return;
    if (!dragged.current || goToMine.current) mapRef.current?.goTo(location.position);
    goToMine.current = false;
  }, [location.position]);

  // A draft, or the request being changed, opens the map where its pin was,
  // rather than waiting for the GPS.
  const [draftPlace] = useState(() =>
    editing ? editing.body.location : userId ? (readDraft(userId)?.location ?? null) : null,
  );
  useEffect(() => {
    if (!draftPlace) return;
    dragged.current = true;
    mapRef.current?.goTo(draftPlace, PIN_ZOOM);
  }, [draftPlace]);

  const showMyLocation = () => {
    if (location.position) mapRef.current?.goTo(location.position);
    goToMine.current = true;
    location.locate();
  };
  const onPinChange = useCallback((place: LatLng, zoom: number) => setPin({ place, zoom }), []);
  const onDrag = useCallback(() => {
    dragged.current = true;
  }, []);

  const precise = pin !== null && pin.zoom >= MIN_PIN_ZOOM;
  // Offline, a pin on a map that may never have loaded there could be anywhere:
  // only a GPS fix makes it trustworthy.
  const located = location.status === "located" && location.position !== null;
  const canSend = precise && (online || located);
  const zoomIn = () => pin && mapRef.current?.goTo(pin.place, PIN_ZOOM);

  // --- What the panel shows ------------------------------------------------
  // Requests waiting on the device count too: the server will see them. The
  // one being changed is already among them.
  const openCount =
    (mine.data?.requests.filter(isOpen).length ?? 0) +
    queued.filter((i) => i.clientRequestId !== editing?.clientRequestId).length;
  const limit =
    outcome?.kind === "limit"
      ? outcome.limit
      : mine.data && openCount >= mine.data.openLimit
        ? mine.data.openLimit
        : null;

  let panel: React.ReactNode;
  let tall = false;
  const onOutcome = (next: FormOutcome) => {
    if (next.kind === "sent") setOutcome({ kind: "sent", phone: next.request.contactPhone });
    else if (next.kind === "queued") setOutcome(next);
    else {
      void mine.refetch();
      const fallback = mine.data?.openLimit ?? 5;
      setOutcome({ kind: "limit", limit: Number.isFinite(next.limit) ? next.limit : fallback });
    }
  };

  if (outcome?.kind === "sent") {
    panel = <Sent phone={outcome.phone} />;
  } else if (outcome?.kind === "queued" && userId) {
    panel = <Queued item={outcome.item} userId={userId} />;
  } else if (limit !== null) {
    panel = <LimitReached limit={limit} />;
  } else if (step === "pin" && !wide) {
    panel = (
      <PinPrompt
        pin={pin}
        precise={precise}
        locating={location.status === "locating"}
        failed={location.status === "denied" || location.status === "unavailable"}
        onMine={showMyLocation}
        onZoomIn={zoomIn}
        onConfirm={() => setStep("form")}
      />
    );
  } else if (userId) {
    tall = true;
    const user = me.data?.user;
    panel = (
      <HelpRequestForm
        className="min-h-0 flex-1"
        userId={userId}
        location={pin?.place ?? { lat: 0, lng: 0 }}
        canSend={canSend}
        cantSendReason={!online && !located ? t("offline.needGps") : undefined}
        // Offline with no saved account the fields start empty.
        defaults={{ contactName: user?.name ?? "", contactPhone: user?.phone ?? "" }}
        accountHasPhone={Boolean(user?.phone)}
        editing={editing}
        header={
          <>
            <PlaceRow
              pin={pin}
              precise={precise}
              wide={wide}
              onChange={() => setStep("pin")}
              onZoomIn={zoomIn}
            />
            {!online && <OfflinePlace located={located} accuracyM={location.accuracyM} />}
          </>
        }
        onOutcome={onOutcome}
      />
    );
  }

  return (
    <main ref={mainRef} className="relative h-dvh overflow-hidden bg-background">
      <PinMap
        ref={mapRef}
        inset={inset}
        onPinChange={onPinChange}
        onDrag={onDrag}
        label={t("mapLabel")}
      />

      <header
        ref={barRef}
        className="glass absolute top-3 left-3 z-[1000] flex h-14 items-center gap-1 rounded-[20px] pr-5 pl-1.5 max-xl:right-3 xl:top-4 xl:left-5"
      >
        <Link
          to={ROUTES.home}
          aria-label={t("back")}
          className="grid size-11 place-items-center rounded-full hover:bg-black/5"
        >
          <ChevronLeft aria-hidden className="size-5" />
        </Link>
        <h1 className="truncate text-[17px] font-semibold">{t("title")}</h1>
      </header>

      {/* Under the bar on a phone; on a wide screen beside it, clear of the card. */}
      <OfflineBanner className="absolute top-[76px] left-3 z-[1000] xl:top-[26px] xl:right-5 xl:left-auto" />

      <section
        ref={panelRef}
        aria-label={t("title")}
        className={cn(
          "glass absolute z-[1000] flex flex-col bg-[var(--glass-solid)]",
          wide
            ? "top-[88px] bottom-5 left-5 w-[400px] rounded-3xl pt-4"
            : cn(
                "inset-x-0 bottom-0 mx-auto max-w-[560px] rounded-t-[28px] md:bottom-4 md:rounded-[28px]",
                tall && "h-[72dvh] md:h-[min(72dvh,720px)]",
              ),
          // A card that only holds a short message keeps to its content.
          wide && !tall && "bottom-auto",
        )}
      >
        {!wide && (
          <span
            aria-hidden
            className="mx-auto mt-2 mb-3 h-1 w-9 shrink-0 rounded-full bg-[#d3d6d0]"
          />
        )}
        {panel}
      </section>
    </main>
  );
}

// The first sheet on a phone: is the pin on the right place?
function PinPrompt({
  pin,
  precise,
  locating,
  failed,
  onMine,
  onZoomIn,
  onConfirm,
}: {
  pin: { place: LatLng } | null;
  precise: boolean;
  locating: boolean;
  failed: boolean;
  onMine: () => void;
  onZoomIn: () => void;
  onConfirm: () => void;
}) {
  const { t } = useTranslation("request");
  const status = locating ? t("pin.locating") : failed ? t("pin.noLocation") : null;
  return (
    <div className="grid gap-3 px-4 pb-4">
      <h2 className="text-[17px] font-semibold">{t("pin.title")}</h2>
      <p className="text-sm leading-relaxed text-muted-foreground">{t("pin.body")}</p>
      <p className="flex items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
        <MapPin aria-hidden className="size-4 shrink-0" />
        <span className="tabular-nums">{status ?? (pin ? formatCoords(pin.place) : "")}</span>
      </p>
      <div className="grid grid-cols-2 gap-2 pt-1">
        <Button
          type="button"
          variant="outline"
          disabled={locating}
          onClick={onMine}
          className="h-12 rounded-xl bg-card text-[15px] font-medium"
        >
          <LocateFixed aria-hidden className="size-[18px]" />
          {t("pin.mine")}
        </Button>
        <Button
          type="button"
          onClick={precise ? onConfirm : onZoomIn}
          className="h-12 rounded-xl text-[15px] font-medium"
        >
          {precise ? t("pin.confirm") : t("pin.zoomIn")}
        </Button>
      </div>
      <Disclaimer compact />
    </div>
  );
}

// Offline: where the pin's trust comes from, the GPS and how close it is, or
// why Send stays off, with the emergency numbers.
function OfflinePlace({ located, accuracyM }: { located: boolean; accuracyM: number | null }) {
  const { t } = useTranslation("request");
  if (located) {
    return accuracyM === null ? null : (
      <p className="text-sm text-muted-foreground">
        {t("offline.gps", { meters: Math.round(accuracyM) })}
      </p>
    );
  }
  return (
    <div className="grid gap-2">
      <p className="text-sm font-medium text-warning-foreground">{t("offline.needGps")}</p>
      <CallNow text={t("sent.urgent")} />
    </div>
  );
}

// The chosen place at the top of the form, with the way to change it.
function PlaceRow({
  pin,
  precise,
  wide,
  onChange,
  onZoomIn,
}: {
  pin: { place: LatLng } | null;
  precise: boolean;
  wide: boolean;
  onChange: () => void;
  onZoomIn: () => void;
}) {
  const { t } = useTranslation("request");
  return (
    <div className="grid gap-1">
      <div className="flex min-h-11 items-center gap-2 text-sm text-muted-foreground">
        <MapPin aria-hidden className="size-4 shrink-0" />
        <span className="min-w-0 flex-1 truncate tabular-nums">
          {pin ? formatCoords(pin.place) : ""}
        </span>
        {!precise ? (
          <button type="button" onClick={onZoomIn} className="shrink-0 font-medium text-primary">
            {t("pin.zoomIn")}
          </button>
        ) : wide ? (
          <span className="shrink-0 text-xs">{t("place.dragHint")}</span>
        ) : (
          <button type="button" onClick={onChange} className="shrink-0 font-medium text-primary">
            {t("place.change")}
          </button>
        )}
      </div>
      {!precise && <p className="text-sm text-warning-foreground">{t("place.notPrecise")}</p>}
    </div>
  );
}

// How much of the map the bar and the panel cover, kept up to date as they
// change size: on a phone the bar on top and the sheet at the bottom, on a
// wide screen the card on the left.
function useInset(
  mainRef: React.RefObject<HTMLElement | null>,
  barRef: React.RefObject<HTMLElement | null>,
  panelRef: React.RefObject<HTMLElement | null>,
  wide: boolean,
): Inset {
  const [inset, setInset] = useState<Inset>(NO_INSET);
  useLayoutEffect(() => {
    const main = mainRef.current;
    const bar = barRef.current;
    const panel = panelRef.current;
    if (!main || !bar || !panel) return;
    const measure = () => {
      const box = main.getBoundingClientRect();
      const top = Math.round(bar.getBoundingClientRect().bottom - box.top + GAP);
      const sheet = panel.getBoundingClientRect();
      const next: Inset = wide
        ? { top, right: 0, bottom: 0, left: Math.round(sheet.right - box.left + GAP) }
        : { top, right: 0, bottom: Math.round(box.bottom - sheet.top + GAP), left: 0 };
      setInset((current) => (sameInset(current, next) ? current : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    [main, bar, panel].forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [mainRef, barRef, panelRef, wide]);
  return inset;
}
