import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronLeft, LocateFixed, MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { isOpen, useMyRequests } from "@/entities/help-request";
import { useMe } from "@/entities/user";
import { useUserLocation } from "@/features/locate-user";
import { HelpRequestForm } from "@/features/send-help-request";
import { ROUTES } from "@/shared/config";
import { errorMessage } from "@/shared/i18n";
import { cn, useDocumentTitle, useMediaQuery } from "@/shared/lib";
import { Button, Disclaimer } from "@/shared/ui";
import { formatCoords, type Inset, type LatLng, NO_INSET, sameInset } from "../lib/pin";
import { LimitReached, Sent } from "./Outcome";
import { PIN_ZOOM, PinMap, type PinMapHandle } from "./PinMap";

// The app's one layout switch, as on the home page.
const WIDE = "(min-width: 80rem)";
// Closer than this, a pin is on a street; further out it could be anywhere.
const MIN_PIN_ZOOM = 15;
// Room between a panel and the pin's area.
const GAP = 8;

type Outcome = { kind: "sent"; phone: string } | { kind: "limit"; limit: number } | null;

// Sending a help request (docs/design/sos-form.html, option C): the map
// fills the screen with a pin in the middle. On a phone a bottom sheet first
// asks whether the pin is on the right place, then rises to hold the form
// while the map, still showing the pin, shrinks above it. On a wide screen the
// sheet is a card on the left and the map with its pin takes the rest.
export function NewRequestPage() {
  const { t } = useTranslation("request");
  useDocumentTitle(t("title"));
  const wide = useMediaQuery(WIDE);
  const me = useMe();
  const mine = useMyRequests();
  const location = useUserLocation({ precise: true });

  const [step, setStep] = useState<"pin" | "form">("pin");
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
  const zoomIn = () => pin && mapRef.current?.goTo(pin.place, PIN_ZOOM);

  // --- What the panel shows ------------------------------------------------
  const openCount = mine.data?.requests.filter(isOpen).length ?? 0;
  const limit =
    outcome?.kind === "limit"
      ? outcome.limit
      : mine.data && openCount >= mine.data.openLimit
        ? mine.data.openLimit
        : null;

  let panel: React.ReactNode;
  let tall = false;
  if (outcome?.kind === "sent") {
    panel = <Sent phone={outcome.phone} />;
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
  } else if (me.data) {
    tall = true;
    const { user } = me.data;
    panel = (
      <HelpRequestForm
        className="min-h-0 flex-1"
        location={pin?.place ?? { lat: 0, lng: 0 }}
        canSend={precise}
        defaults={{ contactName: user.name, contactPhone: user.phone }}
        accountHasPhone={Boolean(user.phone)}
        header={
          <PlaceRow
            pin={pin}
            precise={precise}
            wide={wide}
            onChange={() => setStep("pin")}
            onZoomIn={zoomIn}
          />
        }
        onSent={(request) => setOutcome({ kind: "sent", phone: request.contactPhone })}
        onLimit={() => {
          void mine.refetch();
          setOutcome({ kind: "limit", limit: mine.data?.openLimit ?? 5 });
        }}
      />
    );
  } else {
    panel = (
      <p role={me.isError ? "alert" : "status"} className="px-4 pb-5 text-sm text-muted-foreground">
        {me.isError ? errorMessage(me.error) : t("loading")}
      </p>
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
          <span aria-hidden className="mx-auto mt-2 mb-3 h-1 w-9 shrink-0 rounded-full bg-[#d3d6d0]" />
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
