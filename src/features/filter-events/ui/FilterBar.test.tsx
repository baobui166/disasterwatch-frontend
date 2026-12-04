import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, expect, test, vi } from "vitest";
import { i18n } from "@/shared/i18n";
import { DEFAULT_PARAMS } from "../model/params";
import { FilterBar } from "./FilterBar";

beforeAll(async () => {
  await i18n.changeLanguage("vi");
});

test("every type is shown by default; tapping one shows only that type", async () => {
  const onChange = vi.fn();
  render(<FilterBar params={DEFAULT_PARAMS} onChange={onChange} />);
  expect(screen.getByRole("button", { name: "Tất cả" })).toHaveAttribute("aria-pressed", "true");
  await userEvent.click(screen.getByRole("button", { name: "Bão" }));
  expect(onChange).toHaveBeenCalledWith({ types: ["cyclone"] });
});

test("type pills add up, and taking the last one off goes back to all", async () => {
  const onChange = vi.fn();
  const { rerender } = render(
    <FilterBar params={{ ...DEFAULT_PARAMS, types: ["cyclone"] }} onChange={onChange} />,
  );
  expect(screen.getByRole("button", { name: "Bão" })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("button", { name: "Tất cả" })).toHaveAttribute("aria-pressed", "false");

  await userEvent.click(screen.getByRole("button", { name: "Lũ lụt" }));
  expect(onChange).toHaveBeenLastCalledWith({ types: ["cyclone", "flood"] });

  rerender(<FilterBar params={{ ...DEFAULT_PARAMS, types: ["cyclone"] }} onChange={onChange} />);
  await userEvent.click(screen.getByRole("button", { name: "Bão" }));
  expect(onChange).toHaveBeenLastCalledWith({ types: null });
});

test("the filter button shows the range and counts the dialog filters that differ", () => {
  const { rerender } = render(<FilterBar params={DEFAULT_PARAMS} onChange={vi.fn()} />);
  expect(screen.getByRole("button", { name: "Bộ lọc · 7 ngày" })).toBeInTheDocument();

  rerender(
    <FilterBar
      params={{ ...DEFAULT_PARAMS, levels: ["green", "orange", "red", "unknown"] }}
      onChange={vi.fn()}
    />,
  );
  expect(screen.getByRole("button", { name: "Bộ lọc (1) · 7 ngày" })).toBeInTheDocument();
});

test("picking a time range in the dialog and applying reports it", async () => {
  const onChange = vi.fn();
  const user = userEvent.setup();
  render(<FilterBar params={DEFAULT_PARAMS} onChange={onChange} />);

  await user.click(screen.getByRole("button", { name: /Bộ lọc/ }));
  await user.click(screen.getByRole("button", { name: "30 ngày" }));
  await user.click(screen.getByRole("button", { name: "Áp dụng" }));

  expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ range: "30d" }));
});

test("turning on 'unknown' in the dialog and applying reports it", async () => {
  const onChange = vi.fn();
  const user = userEvent.setup();
  render(<FilterBar params={DEFAULT_PARAMS} onChange={onChange} />);

  await user.click(screen.getByRole("button", { name: /Bộ lọc/ }));
  await user.click(screen.getByRole("checkbox", { name: "Chưa xác định" }));
  await user.click(screen.getByRole("button", { name: "Áp dụng" }));

  expect(onChange).toHaveBeenCalledWith(
    expect.objectContaining({ levels: expect.arrayContaining(["unknown"]) }),
  );
});

test("reset puts the defaults back", async () => {
  const onChange = vi.fn();
  const user = userEvent.setup();
  render(
    <FilterBar params={{ ...DEFAULT_PARAMS, radius: 500, range: "24h" }} onChange={onChange} />,
  );

  await user.click(screen.getByRole("button", { name: "Bộ lọc (1) · 24 giờ" }));
  await user.click(screen.getByRole("button", { name: "Đặt lại" }));

  expect(onChange).toHaveBeenCalledWith({
    range: DEFAULT_PARAMS.range,
    levels: DEFAULT_PARAMS.levels,
    radius: DEFAULT_PARAMS.radius,
  });
});

// jsdom does no layout: a 300px-wide row over 700px of pills, scrolled by `left`.
function sizeRow(row: HTMLElement, left: number) {
  Object.defineProperties(row, {
    scrollLeft: { value: left, configurable: true },
    scrollWidth: { value: 700, configurable: true },
    clientWidth: { value: 300, configurable: true },
  });
}
const nextFrame = () => act(() => new Promise((r) => requestAnimationFrame(() => r(null))));

test("the row fades on the side that still has pills to swipe to", async () => {
  render(<FilterBar params={DEFAULT_PARAMS} onChange={vi.fn()} />);
  const row = screen.getByRole("button", { name: "Tất cả" }).parentElement!;

  sizeRow(row, 0);
  await nextFrame();
  expect(row).toHaveAttribute("data-more-after");
  expect(row).not.toHaveAttribute("data-more-before");

  sizeRow(row, 150);
  act(() => row.dispatchEvent(new Event("scroll")));
  expect(row).toHaveAttribute("data-more-before");
  expect(row).toHaveAttribute("data-more-after");

  sizeRow(row, 400);
  act(() => row.dispatchEvent(new Event("scroll")));
  expect(row).toHaveAttribute("data-more-before");
  expect(row).not.toHaveAttribute("data-more-after");
});

// Phone and tablet: one summary button, the choices in a panel under it.
test("compact: the button sums up the filters and opens a panel", async () => {
  const user = userEvent.setup();
  const { rerender } = render(<FilterBar compact params={DEFAULT_PARAMS} onChange={vi.fn()} />);
  const button = screen.getByRole("button", { name: "Bộ lọc · 7 ngày · Tất cả loại" });
  expect(button).toHaveAttribute("aria-expanded", "false");

  rerender(
    <FilterBar compact params={{ ...DEFAULT_PARAMS, types: ["flood"] }} onChange={vi.fn()} />,
  );
  expect(screen.getByRole("button", { name: "Bộ lọc · 7 ngày · Lũ lụt" })).toBeInTheDocument();
  rerender(
    <FilterBar
      compact
      params={{ ...DEFAULT_PARAMS, types: ["flood", "cyclone"], radius: 500 }}
      onChange={vi.fn()}
    />,
  );
  await user.click(screen.getByRole("button", { name: "Bộ lọc (1) · 7 ngày · 2 loại" }));
  expect(await screen.findByRole("dialog", { name: "Bộ lọc" })).toBeInTheDocument();
});

test("compact: types and range in the panel apply at once", async () => {
  const onChange = vi.fn();
  const user = userEvent.setup();
  render(
    <FilterBar compact params={{ ...DEFAULT_PARAMS, types: ["cyclone"] }} onChange={onChange} />,
  );
  await user.click(screen.getByRole("button", { name: /Bộ lọc/ }));

  await user.click(await screen.findByRole("button", { name: "Lũ lụt" }));
  expect(onChange).toHaveBeenLastCalledWith({ types: ["cyclone", "flood"] });
  await user.click(screen.getByRole("button", { name: "Tất cả loại" }));
  expect(onChange).toHaveBeenLastCalledWith({ types: null });
  await user.click(screen.getByRole("button", { name: "30 ngày" }));
  expect(onChange).toHaveBeenLastCalledWith({ range: "30d" });
});

test("compact: the panel leads to the full dialog for level and radius", async () => {
  const user = userEvent.setup();
  render(<FilterBar compact params={DEFAULT_PARAMS} onChange={vi.fn()} />);
  await user.click(screen.getByRole("button", { name: /Bộ lọc/ }));
  await user.click(await screen.findByRole("button", { name: /Mức độ, bán kính/ }));

  expect(await screen.findByRole("checkbox", { name: "Chưa xác định" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Áp dụng" })).toBeInTheDocument();
});
