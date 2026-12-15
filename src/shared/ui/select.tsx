import { Check, ChevronDown } from "lucide-react";
import { Select as SelectPrimitive } from "radix-ui";
import { cn } from "@/shared/lib/cn";

// A choice from a short list, on Radix Select: a chip that opens a list
// styled like the rest of the app, in place of the system's own menu.
// Keyboard and screen readers work as with a native select (a combobox).
// `all` adds a first item that clears the choice (value null), for filters;
// the chip then reads "Label: All". A chosen value colours the chip.

// Radix keeps "" for "nothing chosen", so the "all" item needs a value of its own.
const ALL = "__all__";

export function Select<T extends string>({
  label,
  value,
  options,
  onChange,
  all,
  className,
}: {
  /** The accessible name, and the chip's text while nothing is chosen. */
  label: string;
  value: T | null;
  options: readonly (readonly [T, string])[];
  onChange: (value: T | null) => void;
  all?: string;
  className?: string;
}) {
  const chosen = options.find(([key]) => key === value)?.[1];
  const empty = all === undefined ? label : `${label}: ${all}`;

  return (
    <SelectPrimitive.Root
      value={value ?? (all === undefined ? "" : ALL)}
      onValueChange={(next) => onChange(next === ALL ? null : (next as T))}
    >
      <SelectPrimitive.Trigger
        aria-label={label}
        className={cn(
          "group inline-flex h-8 items-center gap-1.5 rounded-lg border border-input bg-card pr-2 pl-2.5 text-[13px] whitespace-nowrap outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=open]:border-ring",
          value && "border-primary text-primary",
          className,
        )}
      >
        <SelectPrimitive.Value>{chosen ?? empty}</SelectPrimitive.Value>
        <SelectPrimitive.Icon asChild>
          <ChevronDown
            aria-hidden
            className="size-3.5 text-muted-foreground transition-transform group-data-[state=open]:rotate-180"
          />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>

      <SelectPrimitive.Portal>
        {/* Above the map and its floating controls, as the other menus. */}
        <SelectPrimitive.Content
          position="popper"
          sideOffset={6}
          collisionPadding={12}
          className="z-[1100] max-h-[var(--radix-select-content-available-height)] min-w-[max(var(--radix-select-trigger-width),10rem)] overflow-hidden rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-lg"
        >
          <SelectPrimitive.Viewport>
            {all !== undefined && <Item value={ALL}>{all}</Item>}
            {options.map(([key, text]) => (
              <Item key={key} value={key}>
                {text}
              </Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}

function Item({ value, children }: { value: string; children: string }) {
  return (
    <SelectPrimitive.Item
      value={value}
      className="flex h-9 cursor-pointer items-center gap-2 rounded-lg pr-2 pl-2.5 text-[13px] outline-none select-none data-[highlighted]:bg-muted data-[state=checked]:font-medium"
    >
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
      <SelectPrimitive.ItemIndicator className="ml-auto">
        <Check aria-hidden className="size-4 text-primary" />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  );
}
