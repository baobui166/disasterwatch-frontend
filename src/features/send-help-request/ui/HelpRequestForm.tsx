import { type ReactNode, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Send } from "lucide-react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import {
  CATEGORY_ICON,
  HELP_CATEGORIES,
  type HelpRequest,
  type NewHelpRequest,
  URGENCIES,
} from "@/entities/help-request";
import { LIMITS } from "@/shared/config";
import { errorMessage } from "@/shared/i18n";
import { cn } from "@/shared/lib";
import { Button, Disclaimer, FormField, Label, Textarea } from "@/shared/ui";
import { type HelpRequestInput, helpRequestSchema, type HelpRequestValues } from "../model/schema";
import { isOpenLimitError, useSendHelpRequest } from "../model/useSendHelpRequest";

interface Props {
  // Where help is needed: the map's pin, chosen by the page.
  location: NewHelpRequest["location"];
  // False while the pin is too far out to tell one street from another.
  canSend?: boolean;
  // Filled in from the account; changed when sending for someone else.
  defaults: { contactName: string; contactPhone: string };
  // An account with no number yet keeps the one typed here (the backend does it).
  accountHasPhone: boolean;
  // Shown at the top of the scrolling part, above the first field.
  header?: ReactNode;
  onSent: (request: HelpRequest) => void;
  // The account already has as many open requests as it may.
  onLimit: () => void;
  className?: string;
}

// The fields of a help request, every one required, with the send button
// kept at the bottom while the fields scroll above it.
export function HelpRequestForm({
  location,
  canSend = true,
  defaults,
  accountHasPhone,
  header,
  onSent,
  onLimit,
  className,
}: Props) {
  const { t } = useTranslation("request");
  const send = useSendHelpRequest();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<HelpRequestInput, unknown, HelpRequestValues>({
    resolver: zodResolver(helpRequestSchema),
    defaultValues: { description: "", ...defaults },
  });
  const message = (key?: string) => (key ? t(key) : undefined);
  const [blocked, setBlocked] = useState(false);

  const submit = handleSubmit((values) => {
    setBlocked(!canSend);
    if (!canSend) return;
    send.mutate(
      { ...values, location },
      {
        onSuccess: ({ request }) => onSent(request),
        onError: (error) => isOpenLimitError(error) && onLimit(),
      },
    );
  });
  const failure =
    blocked && !canSend
      ? t("form.pinFirst")
      : send.error && !isOpenLimitError(send.error)
        ? errorMessage(send.error)
        : null;

  return (
    <form noValidate onSubmit={submit} className={cn("flex min-h-0 flex-col", className)}>
      <div className="relative grid min-h-0 flex-1 content-start gap-5 overflow-y-auto px-4 pt-1 pb-4">
        {header}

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
                  level === "high"
                    ? "has-checked:text-destructive"
                    : "has-checked:text-foreground",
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
          <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {failure}
          </p>
        )}
        <Button
          type="submit"
          disabled={send.isPending}
          className="h-12 w-full rounded-xl text-base font-medium"
        >
          <Send aria-hidden className="size-[18px]" />
          {send.isPending ? t("form.sending") : t("form.submit")}
        </Button>
      </div>
    </form>
  );
}
