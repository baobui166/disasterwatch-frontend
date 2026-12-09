import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib";
import { REJECT_REASONS, type RejectReason } from "../model/types";

export const reasonOption =
  "grid cursor-pointer grid-cols-[18px_1fr] items-center gap-2.5 rounded-xl border border-border px-3 py-2.5 text-sm has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50";
export const reasonRadio =
  "size-[18px] appearance-none rounded-full border-[1.5px] border-input bg-card checked:border-[5px] checked:border-destructive";

// One of the fixed reasons for refusing a request, and below, the sentence
// its sender will read. `children` goes between the two (the request a
// duplicate repeats).
export function RejectReasonPicker({
  value,
  onChange,
  name,
  children,
}: {
  value: RejectReason | null;
  onChange: (reason: RejectReason) => void;
  name: string;
  children?: React.ReactNode;
}) {
  const { t } = useTranslation("admin");

  return (
    <>
      <fieldset className="grid gap-1.5">
        <legend className="mb-2 text-[13px] text-muted-foreground">{t("reject.title")}</legend>
        {REJECT_REASONS.map((code) => (
          <label
            key={code}
            className={cn(
              reasonOption,
              value === code && "border-destructive shadow-[inset_0_0_0_1px_var(--destructive)]",
            )}
          >
            <input
              type="radio"
              name={name}
              value={code}
              checked={value === code}
              onChange={() => onChange(code)}
              className={reasonRadio}
            />
            {t(`reject.reasons.${code}`)}
          </label>
        ))}
      </fieldset>

      {children}

      {value && (
        <p className="rounded-xl bg-muted px-3 py-2.5 text-[13px] text-muted-foreground">
          {t("reject.sees")}{" "}
          <span className="font-medium text-foreground">{t(`request:reason.${value}`)}</span>
        </p>
      )}
    </>
  );
}
