import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { StageTrack } from "@/entities/help-request";
import { EMERGENCY_NUMBERS, ROUTES } from "@/shared/config";
import { cn } from "@/shared/lib";
import { buttonVariants } from "@/shared/ui";

// "If a life is in danger, don't wait: call 113, 114 or 115", the numbers one tap away.
function CallNow({ text }: { text: string }) {
  const { t } = useTranslation();
  return (
    <p className="rounded-xl bg-muted px-3 py-2.5 text-sm">
      {text}{" "}
      {EMERGENCY_NUMBERS.map(({ number, label }, i) => (
        <span key={number}>
          {i > 0 && (i === EMERGENCY_NUMBERS.length - 1 ? ` ${t("or")} ` : ", ")}
          <a
            href={`tel:${number}`}
            aria-label={`${number} (${t(label)})`}
            className="font-semibold text-sos"
          >
            {number}
          </a>
        </span>
      ))}
    </p>
  );
}

const action = "h-12 w-full rounded-xl text-base font-medium";
const primary = cn(buttonVariants(), action);
const secondary = cn(buttonVariants({ variant: "outline" }), action);

// Following the request comes first; the map is the way out.
function Actions() {
  const { t } = useTranslation("request");
  return (
    <div className="grid gap-2">
      <Link to={ROUTES.myRequests} className={primary}>
        {t("toMine")}
      </Link>
      <Link to={ROUTES.home} className={secondary}>
        {t("toMap")}
      </Link>
    </div>
  );
}

export function Sent({ phone }: { phone: string }) {
  const { t } = useTranslation("request");
  return (
    <div className="grid gap-4 px-4 pt-2 pb-5" role="status">
      <StageTrack status="pending" labelled />
      <h2 className="text-xl font-semibold tracking-tight">{t("sent.title")}</h2>
      <p className="text-[15px] leading-relaxed text-muted-foreground">
        {t("sent.body", { phone })}
      </p>
      <CallNow text={t("sent.urgent")} />
      <Actions />
    </div>
  );
}

export function LimitReached({ limit }: { limit: number }) {
  const { t } = useTranslation("request");
  return (
    <div className="grid gap-4 px-4 pt-2 pb-5">
      <h2 className="text-xl font-semibold tracking-tight">{t("limit.title", { limit })}</h2>
      <p className="text-[15px] leading-relaxed text-muted-foreground">
        {t("limit.body", { limit })}
      </p>
      <CallNow text={t("limit.urgent")} />
      <Actions />
    </div>
  );
}
