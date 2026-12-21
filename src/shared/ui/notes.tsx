import { useTranslation } from "react-i18next";
import { cn } from "@/shared/lib/cn";
import { Button } from "./button";

// Something went wrong, said in place: an alert on a red tint. With `onRetry`
// it also offers to try again (a list that did not load).
export function ErrorNote({
  children,
  onRetry,
  className,
}: {
  children: React.ReactNode;
  onRetry?: () => void;
  className?: string;
}) {
  const { t } = useTranslation();
  return (
    <p
      role="alert"
      className={cn(
        "rounded-xl bg-destructive/10 text-sm text-destructive",
        onRetry ? "flex items-center gap-3 px-4 py-3" : "px-3 py-2",
        className,
      )}
    >
      {children}
      {onRetry && (
        <Button variant="outline" size="sm" className="ml-auto" onClick={onRetry}>
          {t("common:retry")}
        </Button>
      )}
    </p>
  );
}

// A list with nothing in it: the reason, in a dashed box where the list would be.
export function EmptyNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
      {children}
    </p>
  );
}
