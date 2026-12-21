import { useEffect } from "react";

// The favicon with a red dot, as mail apps do, so a tab left in the
// background still says there is work waiting. Only the SVG icon changes:
// browsers that use the .ico (older Safari) keep the plain one.
const ICON = 'link[rel="icon"][type="image/svg+xml"]';
const DOTTED = "/favicon-dot.svg";

export function useFaviconDot(on: boolean) {
  useEffect(() => {
    const link = document.querySelector<HTMLLinkElement>(ICON);
    const plain = link?.getAttribute("href");
    if (!on || !link || !plain) return;
    link.setAttribute("href", DOTTED);
    return () => {
      link.setAttribute("href", plain);
    };
  }, [on]);
}
