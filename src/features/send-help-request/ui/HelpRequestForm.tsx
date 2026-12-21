import { type ReactNode, useEffect, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Send } from "lucide-react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import {
  addToOutbox,
  CATEGORY_ICON,
  HELP_CATEGORIES,
  type HelpRequest,
  mayHaveArrived,
  type NewHelpRequest,
  type OutboxItem,
  readOutbox,
  updateOutboxItem,
  URGENCIES,
} from "@/entities/help-request";
import type { ApiError } from "@/shared/api";
import { LIMITS } from "@/shared/config";
import { errorMessage } from "@/shared/i18n";
import { cn } from "@/shared/lib";
import { Button, Disclaimer, FormField, Label, Textarea } from "@/shared/ui";
import { clearDraft, isStaleDraft, readDraft, saveDraft } from "../model/draft";
import { type HelpRequestInput, helpRequestSchema, type HelpRequestValues } from "../model/schema";
import { flushOutbox, type SendResult, subscribeSendResults } from "../model/sendOutbox";

// What became of a press on Send, for the page to show.
export type FormOutcome =
  | { kind: "sent"; request: HelpRequest }
  | { kind: "queued"; item: OutboxItem } // waiting on the device for a network
  | { kind: "limit"; limit: number };

interface Props {
  userId: string;
  // Where help is needed: the map's pin, chosen by the page.
  location: NewHelpRequest["location"];
  // False while the pin cannot be trusted (too far out, or offline with no GPS).
  canSend?: boolean;
  // Why Send is off, shown when it is pressed anyway (default: zoom in first).
  cantSendReason?: string;
  // Filled in from the account; changed when sending for someone else.
  defaults: { contactName: string; contactPhone: string };
  // An account with no number yet keeps the one typed here (the backend does it).
  accountHasPhone: boolean;
  // Shown at the top of the scrolling part, above the first field.
  header?: ReactNode;
  // A request waiting in the outbox, opened to be changed before it goes.
  editing?: OutboxItem;
  onOutcome: (outcome: FormOutcome) => void;
  className?: string;
}

// After the last key, the form is kept as a draft on the device.
const SAVE_DELAY_MS = 500;

const fieldsOf = ({
  category,
  urgency,
  description,
  contactName,
  contactPhone,
}: NewHelpRequest) => ({
  category,
  urgency,
  description,
  contactName,
  contactPhone,
});

// Sends the outbox now and hands back what became of this one item, whoever
// sent it (this flush, or the runner's if it held the lock first). Null when
// it did not come up (the network dropped before its turn).
async function sendNow(userId: string, id: string): Promise<SendResult | null> {
  const heard: { result: SendResult | null } = { result: null };
  const stop = subscribeSendResults((owner, item, result) => {
    if (owner === userId && item.clientRequestId === id) heard.result = result;
  });
  try {
    await flushOutbox(userId);
  } catch {
    // Treated as not sent: the item stays in the outbox.
  } finally {
    stop();
  }
  return heard.result;
}

// The fields of a help request, every one required, with the send button
// kept at the bottom while the fields scroll above it. Every Send goes through
// the outbox: out at once with a network, kept on the device without one.
// What is typed is kept as a draft, never sent by itself.
export function HelpRequestForm({
  userId,
  location,
  canSend = true,
  cantSendReason,
  defaults,
  accountHasPhone,
  header,
  editing,
  onOutcome,
  className,
}: Props) {
  const { t, i18n } = useTranslation("request");
  // The draft found when the form opened. Editing a queued request leaves
  // the draft alone: it is another, unsent form.
  const [opened] = useState(() => (editing ? null : readDraft(userId)));
  const [hasDraft, setHasDraft] = useState(opened !== null);
  const [stale, setStale] = useState(() => opened !== null && isStaleDraft(opened, new Date()));
  const blank = { description: "", ...defaults };
  const {
    register,
    handleSubmit,
    reset,
    getValues,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<HelpRequestInput, unknown, HelpRequestValues>({
    resolver: zodResolver(helpRequestSchema),
    defaultValues: editing ? fieldsOf(editing.body) : { ...blank, ...opened?.values },
  });
  const message = (key?: string) => (key ? t(key) : undefined);
  const [blocked, setBlocked] = useState(false);
  const [refusal, setRefusal] = useState<ApiError | null>(null);
  const [tooLate, setTooLate] = useState(false);

  // The account's name and number may arrive after the form opened (offline,
  // then the account loads): fill the fields still empty.
  useEffect(() => {
    if (editing) return;
    if (!getValues("contactName") && defaults.contactName) {
      setValue("contactName", defaults.contactName);
    }
    if (!getValues("contactPhone") && defaults.contactPhone) {
      setValue("contactPhone", defaults.contactPhone);
    }
  }, [defaults.contactName, defaults.contactPhone, editing, getValues, setValue]);

  // --- The draft -------------------------------------------------------------
  const where = useRef(location);
  useEffect(() => {
    where.current = location;
  }, [location]);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // True while keys wait for the delay before being kept.
  const pending = useRef(false);
  const keep = () => {
    pending.current = false;
    saveDraft(userId, { values: getValues(), location: where.current });
    setHasDraft(true);
  };
  const stopSaving = () => {
    clearTimeout(timer.current);
    pending.current = false;
  };
  // Listens on the <form>: only what the person types or picks gets here,
  // not the form filling itself in (defaults, reset).
  const scheduleSave = () => {
    if (editing) return;
    pending.current = true;
    clearTimeout(timer.current);
    timer.current = setTimeout(keep, SAVE_DELAY_MS);
  };
  // Leaving the page within the delay still keeps the last keys.
  const keepOnLeave = useRef(keep);
  useEffect(() => {
    keepOnLeave.current = keep;
  });
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      if (pending.current) keepOnLeave.current();
    },
    [],
  );

  const clear = () => {
    reset(blank);
    stopSaving();
    clearDraft(userId);
    setHasDraft(false);
    setStale(false);
  };

  // --- Send ------------------------------------------------------------------
  const send = async (values: HelpRequestValues) => {
    setBlocked(!canSend);
    setRefusal(null);
    setTooLate(false);
    if (!canSend) return;

    const body: NewHelpRequest = { ...values, location };
    let item: OutboxItem;
    if (editing) {
      const now = readOutbox(userId).find((i) => i.clientRequestId === editing.clientRequestId);
      // Sent (or tried) while it was being edited: it can no longer change.
      if (!now || mayHaveArrived(now)) {
        setTooLate(true);
        return;
      }
      updateOutboxItem(userId, now.clientRequestId, { body });
      item = { ...now, body };
    } else {
      stopSaving();
      item = addToOutbox(userId, body);
      clearDraft(userId);
      setHasDraft(false);
    }

    if (!navigator.onLine) {
      onOutcome({ kind: "queued", item });
      return;
    }
    const result = await sendNow(userId, item.clientRequestId);
    if (result?.kind === "sent") onOutcome({ kind: "sent", request: result.request });
    else if (result?.kind === "limit") onOutcome({ kind: "limit", limit: result.limit });
    else if (result?.kind === "invalid") {
      setRefusal(result.error);
      if (result.draft) setHasDraft(true); // the text went back into the draft
    } else if (result?.kind === "blocked") setRefusal(result.error);
    else {
      const now = readOutbox(userId).find((i) => i.clientRequestId === item.clientRequestId);
      onOutcome({ kind: "queued", item: now ?? item });
    }
  };

  const failure =
    blocked && !canSend
      ? (cantSendReason ?? t("form.pinFirst"))
      : tooLate
        ? t("queued.editTooLate")
        : refusal
          ? errorMessage(refusal)
          : null;
  const savedAt =
    opened &&
    new Date(opened.savedAt).toLocaleTimeString(i18n.language, {
      hour: "2-digit",
      minute: "2-digit",
    });

  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(send)(event)}
      onChange={scheduleSave}
      className={cn("flex min-h-0 flex-col", className)}
    >
      <div className="relative grid min-h-0 flex-1 content-start gap-5 overflow-y-auto px-4 pt-1 pb-4">
        {header}

        {(stale || hasDraft) && (
          <div className="flex items-start gap-3 rounded-xl bg-muted px-3 py-2.5 text-sm">
            <p className="min-w-0 flex-1 text-muted-foreground">
              {stale ? t("draft.stale", { time: savedAt }) : null}
            </p>
            {hasDraft && (
              <button type="button" onClick={clear} className="shrink-0 font-medium text-primary">
                {t("draft.clear")}
              </button>
            )}
          </div>
        )}

        <fieldset
          className="grid gap-2"
          aria-describedby={errors.category ? "request-category-error" : undefined}
        >
          <legend className="mb-2 text-[15px] font-medium">{t("form.category")}</legend>
          <div className="grid grid-cols-3 gap-2">
            {HELP_CATEGORIES.map((category) => {
              const Icon = CATEGORY_ICON[category];
              return (
                <label
                  key={category}
                  className="flex h-[72px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-input bg-card text-sm text-foreground transition-colors has-checked:border-primary has-checked:bg-[#f1f7f3] has-checked:font-medium has-checked:text-primary has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50"
                >
                  <input
                    type="radio"
                    value={category}
                    className="sr-only"
                    {...register("category")}
                  />
                  <Icon aria-hidden className="size-[18px]" strokeWidth={1.75} />
                  {t(`category.${category}`)}
                </label>
              );
            })}
          </div>
          {errors.category && (
            <p id="request-category-error" className="text-sm text-destructive">
              {message(errors.category.message)}
            </p>
          )}
        </fieldset>

        <fieldset
          className="grid gap-2"
          aria-describedby={errors.urgency ? "request-urgency-error" : undefined}
        >
          <legend className="mb-2 text-[15px] font-medium">{t("form.urgency")}</legend>
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">
            {URGENCIES.map((level) => (
              <label
                key={level}
                className={cn(
                  "flex h-10 cursor-pointer items-center justify-center rounded-lg text-sm text-muted-foreground transition-colors has-checked:bg-card has-checked:font-medium has-checked:shadow-sm has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50",
                  level === "high" ? "has-checked:text-destructive" : "has-checked:text-foreground",
                )}
              >
                <input type="radio" value={level} className="sr-only" {...register("urgency")} />
                {t(`urgency.${level}`)}
              </label>
            ))}
          </div>
          {errors.urgency && (
            <p id="request-urgency-error" className="text-sm text-destructive">
              {message(errors.urgency.message)}
            </p>
          )}
        </fieldset>

        <div className="grid gap-1.5">
          <Label htmlFor="request-description">{t("form.description")}</Label>
          <Textarea
            id="request-description"
            placeholder={t("form.descriptionPlaceholder")}
            maxLength={LIMITS.DESCRIPTION}
            aria-invalid={errors.description ? true : undefined}
            aria-describedby={errors.description ? "request-description-error" : undefined}
            {...register("description")}
          />
          {errors.description && (
            <p id="request-description-error" className="text-sm text-destructive">
              {message(errors.description.message)}
            </p>
          )}
        </div>

        <FormField
          id="request-name"
          label={t("form.name")}
          autoComplete="name"
          maxLength={LIMITS.PERSON_NAME}
          className="h-12 rounded-xl bg-card"
          error={message(errors.contactName?.message)}
          {...register("contactName")}
        />
        <FormField
          id="request-phone"
          label={t("form.phone")}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          maxLength={LIMITS.PHONE}
          className="h-12 rounded-xl bg-card"
          hint={accountHasPhone ? t("form.phoneHint") : t("form.phoneSaved")}
          error={message(errors.contactPhone?.message)}
          {...register("contactPhone")}
        />

        <Disclaimer compact />
      </div>

      <div className="grid shrink-0 gap-2 border-t border-border bg-card px-4 pt-3 pb-4">
        {failure && (
          <p
            role="alert"
            className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {failure}
          </p>
        )}
        <Button
          type="submit"
          disabled={isSubmitting}
          className="h-12 w-full rounded-xl text-base font-medium"
        >
          <Send aria-hidden className="size-[18px]" />
          {isSubmitting ? t("form.sending") : t("form.submit")}
        </Button>
      </div>
    </form>
  );
}
