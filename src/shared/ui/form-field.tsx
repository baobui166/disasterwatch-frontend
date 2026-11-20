import type { ComponentProps } from "react";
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
export function FormField({ id, label, error, hint, className, ...input }: FormFieldProps) {
  const messageId = `${id}-message`;
  const message = error ?? hint;
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={message ? messageId : undefined}
        className={cn("h-11 text-base", className)}
        {...input}
      />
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
