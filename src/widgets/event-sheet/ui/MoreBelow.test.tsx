import { useRef } from "react";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, expect, test, vi } from "vitest";
import { i18n } from "@/shared/i18n";
import { MoreBelow } from "./MoreBelow";

beforeAll(async () => {
  await i18n.changeLanguage("vi");
});
afterEach(() => {
  vi.restoreAllMocks();
});

// jsdom does no layout: a 300px-tall area over ten 60px rows, scrolled by `top`.
function List({ top = 0 }: { top?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div>
      <div
        data-testid="area"
        ref={(el) => {
          ref.current = el;
          if (!el) return;
          Object.defineProperties(el, {
            scrollTop: { value: top, configurable: true },
            scrollHeight: { value: 600, configurable: true },
            clientHeight: { value: 300, configurable: true },
            scrollBy: { value: vi.fn(), configurable: true },
          });
          el.getBoundingClientRect = () => ({ top: 0, bottom: 300 }) as DOMRect;
          el.querySelectorAll("li").forEach((li, i) => {
            li.getBoundingClientRect = () => ({ bottom: (i + 1) * 60 - top }) as DOMRect;
          });
        }}
      >
        <ul>
          {Array.from({ length: 10 }, (_, i) => (
            <li key={i}>row {i}</li>
          ))}
        </ul>
      </div>
      <MoreBelow scrollRef={ref} watch={top} />
    </div>
  );
}

const nextFrame = () => act(() => new Promise((r) => requestAnimationFrame(() => r(null))));

test("counts the rows below the view and scrolls down on tap", async () => {
  render(<List />);
  await nextFrame();
  const pill = screen.getByRole("button", { name: "Còn 5 sự kiện bên dưới, cuộn xuống" });
  expect(pill).toHaveTextContent("Còn 5 sự kiện");

  await userEvent.click(pill);
  expect(screen.getByTestId("area").scrollBy).toHaveBeenCalled();
});

test("gone once scrolled to the end", async () => {
  render(<List top={300} />);
  await nextFrame();
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});
