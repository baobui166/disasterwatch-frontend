import { cn } from "@/shared/lib";

// One choice out of a few, as a row of pills.
export function Segments<T extends string | number>({
  options,
  value,
  label,
  onChange,
}: {
  options: readonly T[];
  value: T;
  label: (option: T) => string;
  onChange: (option: T) => void;
}) {
  return (
    <div className="col-span-2 flex gap-2">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          onClick={() => onChange(option)}
          className={cn(
            "h-11 flex-1 rounded-full border text-sm font-medium",
            value === option ? "border-foreground bg-foreground text-background" : "bg-card",
          )}
        >
          {label(option)}
        </button>
      ))}
    </div>
  );
}
