import { render, screen } from "@testing-library/react";
import { beforeAll, expect, test } from "vitest";
import { i18n } from "@/shared/i18n";
import { MapLegend } from "./MapLegend";

beforeAll(async () => {
  await i18n.changeLanguage("vi");
});

test("shows the alert scale from low to high", () => {
  render(<MapLegend />);
  expect(screen.getByText("Mức cảnh báo")).toBeInTheDocument();
  expect(screen.getByText("Thấp")).toBeInTheDocument();
  expect(screen.getByText("Cao")).toBeInTheDocument();
});
