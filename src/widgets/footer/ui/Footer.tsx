import { Disclaimer } from "@/shared/ui";

// Required on every page (project-spec 1.3). The map page has no footer: it
// shows the same disclaimer at the bottom of its sheet.
export function Footer() {
  return (
    <footer className="border-t bg-warning text-warning-foreground">
      <Disclaimer className="mx-auto max-w-screen-md px-4 py-5" />
    </footer>
  );
}
