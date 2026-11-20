import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, expect, test, vi } from "vitest";
import { i18n } from "@/shared/i18n";
import { DEFAULT_PARAMS } from "../model/params";
import { FilterBar } from "./FilterBar";

beforeAll(async () => {
  await i18n.changeLanguage("vi");
});

test("picking a time range reports it", async () => {
  const onChange = vi.fn();
  render(<FilterBar params={DEFAULT_PARAMS} onChange={onChange} />);
  await userEvent.click(screen.getByRole("button", { name: "30 ngày" }));
  expect(onChange).toHaveBeenCalledWith({ range: "30d" });
});

test("the filter button counts the filters that differ from the defaults", () => {
  const { rerender } = render(<FilterBar params={DEFAULT_PARAMS} onChange={vi.fn()} />);
  expect(screen.getByRole("button", { name: "Bộ lọc" })).toBeInTheDocument();

  rerender(
    <FilterBar
      params={{ ...DEFAULT_PARAMS, levels: ["green", "orange", "red", "unknown"] }}
      onChange={vi.fn()}
    />,
  );
  expect(screen.getByRole("button", { name: "Bộ lọc (1)" })).toBeInTheDocument();
});

test("turning on 'unknown' in the dialog and applying reports it", async () => {
  const onChange = vi.fn();
  const user = userEvent.setup();
  render(<FilterBar params={DEFAULT_PARAMS} onChange={onChange} />);

  await user.click(screen.getByRole("button", { name: "Bộ lọc" }));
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
    <FilterBar params={{ ...DEFAULT_PARAMS, radius: 500, types: ["flood"] }} onChange={onChange} />,
  );

  await user.click(screen.getByRole("button", { name: "Bộ lọc (2)" }));
  await user.click(screen.getByRole("button", { name: "Đặt lại" }));

  expect(onChange).toHaveBeenCalledWith({
    types: DEFAULT_PARAMS.types,
    levels: DEFAULT_PARAMS.levels,
    radius: DEFAULT_PARAMS.radius,
  });
});
