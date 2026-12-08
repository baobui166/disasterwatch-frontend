import { cn } from "@/shared/lib/cn";

// A keyboard key, as in "press V". `onDark` for keys inside a filled button.
export function Kbd({
  children,
  onDark = false,
  className,
}: {
  children: React.ReactNode;
  onDark?: boolean;
  className?: string;
}) {
  return (
    <kbd
      className={cn(
        "inline-grid h-5 min-w-5 place-items-center rounded-[5px] border border-b-2 px-1 font-sans text-[11px] leading-none font-medium",
        onDark
          ? "border-white/30 bg-white/10 text-white"
          : "border-input bg-card text-muted-foreground",
        className,
      )}
    >
      {children}
    </kbd>
  );
}
