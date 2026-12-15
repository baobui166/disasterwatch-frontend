import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

// A titled card: a white panel on the grey page (the account page).
// `action` sits at the end of the title row.
export function Panel({
  id,
  title,
  action,
  className,
  bodyClassName,
  children,
}: {
  id: string;
  title: string;
  action?: ReactNode;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={cn(
        "scroll-mt-28 rounded-[16px] border border-foreground/8 bg-card md:scroll-mt-24",
        className,
      )}
    >
      <div className="flex items-center gap-2 px-5 pt-4">
        <h2 id={`${id}-title`} className="flex-1 text-[15px] font-semibold">
          {title}
        </h2>
        {action}
      </div>
      <div className={cn("px-5 pt-4 pb-5", bodyClassName)}>{children}</div>
    </section>
  );
}
