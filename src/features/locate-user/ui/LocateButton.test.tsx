import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, expect, test, vi } from "vitest";
import { i18n } from "@/shared/i18n";
import { LocateButton } from "./LocateButton";

beforeAll(async () => {
  await i18n.changeLanguage("vi");
});

test("shown when the location was refused, and asks again on tap", async () => {
  const onLocate = vi.fn();
  render(<LocateButton status="denied" onLocate={onLocate} />);
  await userEvent.click(screen.getByRole("button", { name: "Dùng vị trí của tôi" }));
  expect(onLocate).toHaveBeenCalledTimes(1);
});

test("shown when no location could be had", () => {
  render(<LocateButton status="unavailable" onLocate={vi.fn()} />);
  expect(screen.getByRole("button", { name: "Dùng vị trí của tôi" })).toBeInTheDocument();
});

test("while locating: says so and cannot be tapped", () => {
  render(<LocateButton status="locating" onLocate={vi.fn()} />);
  expect(screen.getByRole("button", { name: "Đang lấy vị trí…" })).toBeDisabled();
});

test("hidden once located", () => {
  const { container } = render(<LocateButton status="located" onLocate={vi.fn()} />);
  expect(container).toBeEmptyDOMElement();
});
