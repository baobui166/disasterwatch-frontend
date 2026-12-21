import { useId } from "react";
import { cn } from "@/shared/lib/cn";

// One choice from two to four, all in sight: a row of segments on a grey
// track. Radio inputs under the labels, so the arrow keys move the choice and
// screen readers hear a group named `label`. Equal segments on a phone; on a
// computer `className` can let them take their text's width.
export function SegmentedControl<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: {
  /** The group's accessible name, not shown. */
  label: string;
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (value: T) => void;
  className?: string;
}) {
  const name = useId();

  return (
    <fieldset
      className={cn("grid auto-cols-fr grid-flow-col gap-1 rounded-xl bg-muted p-1", className)}
    >
      <legend className="sr-only">{label}</legend>
      {options.map(([key, text]) => (
        <label
          key={key}
          className={cn(
            "flex cursor-pointer items-center justify-center rounded-lg px-1 py-2 text-sm has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50 md:px-3.5 md:py-[7px] md:text-[13px]",
            value === key
              ? "bg-card font-semibold text-foreground shadow-[0_1px_2px_rgba(15,16,21,0.08)]"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <input
            type="radio"
            name={name}
            value={key}
            checked={value === key}
            onChange={() => onChange(key)}
            className="sr-only"
          />
          {text}
        </label>
      ))}
    </fieldset>
  );
}
