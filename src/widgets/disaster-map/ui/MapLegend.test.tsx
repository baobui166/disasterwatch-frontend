import { render, screen } from "@testing-library/react";
import { beforeAll, expect, test } from "vitest";
import { i18n } from "@/shared/i18n";
import { MapLegend } from "./MapLegend";

beforeAll(async () => {
  await i18n.changeLanguage("vi");
});

test("shows the three-level scale and says nothing is hidden when nothing is", () => {
  render(<MapLegend hidden={[]} />);
  expect(screen.getByText("Mức cảnh báo")).toBeInTheDocument();
  expect(screen.getByText("Thấp")).toBeInTheDocument();
  expect(screen.getByText("Trung bình")).toBeInTheDocument();
  expect(screen.getByText("Cao")).toBeInTheDocument();
  expect(screen.queryByText(/Đang ẩn/)).not.toBeInTheDocument();
});

test("says how many events of each level the filter hides, red included", () => {
  render(
    <MapLegend
      hidden={[
        { level: "red", count: 3 },
        { level: "unknown", count: 12 },
      ]}
    />,
  );
  expect(screen.getByText("Đang ẩn 3 sự kiện mức Cao")).toBeInTheDocument();
  expect(screen.getByText("Đang ẩn 12 sự kiện mức Chưa xác định")).toBeInTheDocument();
});
