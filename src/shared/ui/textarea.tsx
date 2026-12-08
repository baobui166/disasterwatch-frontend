import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/cn";

// A multi-line input with the same border, focus ring and error state as Input.
function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "field-sizing-content min-h-24 w-full min-w-0 rounded-xl border border-input bg-card px-3 py-2.5 text-base outline-none placeholder:text-muted-foreground disabled:opacity-50",
        "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
        "aria-invalid:border-destructive aria-invalid:ring-destructive/20",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
