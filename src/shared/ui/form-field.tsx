import { type ComponentProps, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { Input } from "./input";
import { Label } from "./label";

type FormFieldProps = ComponentProps<"input"> & {
  id: string;
  label: string;
  /** Already translated; shown under the input and read out with it. */
  error?: string;
  /** Already translated; shown while there is no error. */
  hint?: string;
};

// A labelled input with its hint or error underneath. Tall enough to tap
// (44px), and the message is tied to the input (aria-describedby) so a screen
// reader announces it. Pass react-hook-form's `register(...)` straight in.
// A password field gets a button that shows what was typed (a toggle, so a
// screen reader hears whether it is on).
export function FormField({ id, label, error, hint, className, type, ...input }: FormFieldProps) {
  const { t } = useTranslation();
  const [shown, setShown] = useState(false);
  const password = type === "password";
  const messageId = `${id}-message`;
  const message = error ?? hint;
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          type={password && shown ? "text" : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          className={cn(
            "h-11 text-base focus-visible:border-input focus-visible:ring-white autofill:shadow-[inset_0_0_0_1000px_white]",
            // Edge adds its own reveal button to password fields: ours replaces it.
            password && "pr-12 [&::-ms-clear]:hidden [&::-ms-reveal]:hidden",
            className,
          )}
          {...input}
        />
        {password && (
          <button
            type="button"
            aria-label={t("field.showPassword")}
            aria-pressed={shown}
            aria-controls={id}
            onClick={() => setShown((s) => !s)}
            className="absolute top-1/2 right-1 grid size-10 -translate-y-1/2 place-items-center rounded-[10px] text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-foreground/30 focus-visible:outline-none"
          >
            {shown ? (
              <EyeOff aria-hidden className="size-4.5" />
            ) : (
              <Eye aria-hidden className="size-4.5" />
            )}
          </button>
        )}
      </div>
      {message && (
        <p
          id={messageId}
          className={cn("text-sm", error ? "text-destructive" : "text-muted-foreground")}
        >
          {message}
        </p>
      )}
    </div>
  );
}
