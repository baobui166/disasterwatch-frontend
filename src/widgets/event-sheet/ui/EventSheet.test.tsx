import type { ComponentProps } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, expect, test, vi } from "vitest";
import type { DisasterEvent } from "@/entities/event";
import { api, ApiError } from "@/shared/api";
import { i18n } from "@/shared/i18n";
import { EventSheet } from "./EventSheet";

beforeAll(async () => {
  await i18n.changeLanguage("vi");
});
afterEach(() => {
  vi.restoreAllMocks();
});

const event = (id: string, over: Partial<DisasterEvent> = {}): DisasterEvent => ({
  id,
  source: "gdacs",
  type: "cyclone",
  alertLevel: "red",
  title: `Bão ${id}`,
  description: null,
  country: "Viet Nam",
  severity: { value: 150, unit: "km/h" },
  location: { type: "Point", coordinates: [106.0, 21.5] },
  zones: [],
  startedAt: "2026-11-19T00:00:00Z",
  endedAt: null,
  sourceUpdatedAt: "2026-11-19T06:00:00Z",
  sourceUrl: `https://www.gdacs.org/report.aspx?eventid=${id}`,
  ...over,
});

type Props = ComponentProps<typeof EventSheet>;
const base: Props = {
  events: [],
  nearCount: null,
  totalCount: 0,
  radiusKm: 300,
  focus: "all",
  hasPosition: false,
  position: null,
  selectedId: null,
  isLoading: false,
  isError: false,
  onRetry: vi.fn(),
  onSelect: vi.fn(),
  onClose: vi.fn(),
  onFocusChange: vi.fn(),
};

const renderSheet = (props: Partial<Props>) =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <EventSheet {...base} {...props} />
    </QueryClientProvider>,
  );

const hasEmergencyNumbers = () =>
  expect(screen.getAllByRole("link").some((a) => a.getAttribute("href") === "tel:113")).toBe(true);

test("near the person: a count, and tapping a row selects it", async () => {
  const onSelect = vi.fn();
  const position = { lat: 21.03, lng: 105.85 };
  renderSheet({
    events: [event("a"), event("b")],
    nearCount: 2,
    totalCount: 5,
    focus: "near",
    hasPosition: true,
    position,
    onSelect,
  });

  expect(screen.getByText("Gần bạn (300 km): 2 sự kiện")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: /Bão a/ }));
  expect(onSelect).toHaveBeenCalledWith("a");
  hasEmergencyNumbers();
});

test("nothing near: says so and offers the whole region", async () => {
  const onFocusChange = vi.fn();
  renderSheet({
    events: [],
    nearCount: 0,
    totalCount: 5,
    focus: "near",
    hasPosition: true,
    position: { lat: 21, lng: 105 },
    onFocusChange,
  });

  expect(screen.getByText("Không có thiên tai nào trong 300 km quanh bạn")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Xem toàn vùng (5)" }));
  expect(onFocusChange).toHaveBeenCalledWith("all");
  hasEmergencyNumbers();
});

test("whole region, nothing in the filter", () => {
  renderSheet({ events: [], totalCount: 0 });
  expect(screen.getByText("Chưa ghi nhận thiên tai trong bộ lọc này")).toBeInTheDocument();
  hasEmergencyNumbers();
});

test("loading failed with nothing to show: error and retry", async () => {
  const onRetry = vi.fn();
  renderSheet({ isError: true, onRetry });
  expect(screen.getByText("Không tải được dữ liệu")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Thử lại" }));
  expect(onRetry).toHaveBeenCalled();
  hasEmergencyNumbers();
});

test("an opened event shows its key numbers, source and NCHMF links, and the distance", () => {
  const e = event("a");
  renderSheet({
    events: [e],
    selectedId: "a",
    hasPosition: true,
    position: { lat: 21.03, lng: 105.85 },
  });

  expect(screen.getByRole("heading", { name: "Bão a" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /GDACS/ })).toHaveAttribute("href", e.sourceUrl);
  expect(screen.getByRole("link", { name: /NCHMF/ })).toHaveAttribute(
    "href",
    "https://nchmf.gov.vn",
  );
  expect(screen.getByText("Sức gió")).toBeInTheDocument();
  expect(screen.getByText("150")).toBeInTheDocument();
  expect(screen.getByText("Cách bạn")).toBeInTheDocument();
  hasEmergencyNumbers();
});

test("an opened event starts at its title, not where the list was scrolled to", () => {
  // jsdom does not scroll, so check the mechanism: a fresh scroll container.
  const props = { events: [event("a"), event("b")], totalCount: 2 };
  const { rerender } = renderSheet(props);
  const scroller = () => screen.getByRole("region").querySelector(".overflow-y-auto");
  const listScroller = scroller();
  rerender(
    <QueryClientProvider client={new QueryClient()}>
      <EventSheet {...base} {...props} selectedId="b" />
    </QueryClientProvider>,
  );
  expect(screen.getByRole("heading", { name: "Bão b" })).toBeInTheDocument();
  expect(scroller()).not.toBe(listScroller);
});

test("says how many events the level filter hides", () => {
  renderSheet({ events: [event("a")], totalCount: 1, hidden: [{ level: "unknown", count: 12 }] });
  expect(screen.getByText("Đang ẩn 12 sự kiện mức Chưa xác định")).toBeInTheDocument();
});

test("an event opened by link but not in the list is fetched", async () => {
  vi.spyOn(api, "get").mockResolvedValue({ event: event("far", { title: "Lũ ở xa" }) });
  renderSheet({ events: [], selectedId: "far" });
  expect(await screen.findByRole("heading", { name: "Lũ ở xa" })).toBeInTheDocument();
});

test("an event that does not exist says so", async () => {
  vi.spyOn(api, "get").mockRejectedValue(
    new ApiError({ status: 404, message: "Event not found", code: "EVENT_NOT_FOUND" }),
  );
  renderSheet({ events: [], selectedId: "gone" });
  expect(await screen.findByText("Không tìm thấy sự kiện")).toBeInTheDocument();
  hasEmergencyNumbers();
});

test("closing an event calls onClose", async () => {
  const onClose = vi.fn();
  renderSheet({ events: [event("a")], selectedId: "a", onClose });
  await userEvent.click(screen.getByRole("button", { name: "Đóng" }));
  expect(onClose).toHaveBeenCalled();
});

test("a failed refresh with old data still shown: says so, with retry", async () => {
  const onRetry = vi.fn();
  renderSheet({ events: [event("a")], totalCount: 1, isError: true, onRetry });
  expect(screen.getByRole("button", { name: /Bão a/ })).toBeInTheDocument();
  expect(screen.getByText("Không tải được dữ liệu mới, đang hiện dữ liệu cũ")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Thử lại" }));
  expect(onRetry).toHaveBeenCalled();
});

test("when the server cut the list, says so", () => {
  renderSheet({ events: [event("a")], totalCount: 1, truncated: true });
  expect(screen.getByText(/Chỉ hiện 500 sự kiện mới nhất/)).toBeInTheDocument();
});

test("an event selected from the map but outside the listed ones is found without the network", () => {
  const get = vi.spyOn(api, "get");
  renderSheet({
    events: [],
    lookup: [event("far", { title: "Bão ngoài bán kính" })],
    selectedId: "far",
  });
  expect(screen.getByRole("heading", { name: "Bão ngoài bán kính" })).toBeInTheDocument();
  expect(get).not.toHaveBeenCalled();
});

test("standing in an event's zone: says so instead of a reassuring distance", () => {
  const ring = [
    [104.85, 20.03],
    [106.85, 20.03],
    [106.85, 22.03],
    [104.85, 22.03],
    [104.85, 20.03],
  ];
  const over = event("over", {
    location: { type: "Point", coordinates: [112, 14] },
    zones: [
      { level: "red", label: "120 km/h", geometry: { type: "Polygon", coordinates: [ring] } },
    ],
  });
  renderSheet({
    events: [over],
    nearCount: 1,
    totalCount: 1,
    focus: "near",
    hasPosition: true,
    position: { lat: 21.03, lng: 105.85 },
  });
  expect(screen.getByText(/Bạn đang trong vùng ảnh hưởng/)).toBeInTheDocument();
  expect(screen.queryByText(/Cách bạn/)).not.toBeInTheDocument();
});

test("as a popover: only a pill with the title until tapped, then the list", async () => {
  renderSheet({
    popover: true,
    events: [],
    nearCount: 0,
    totalCount: 3,
    focus: "near",
    hasPosition: true,
    position: { lat: 21.03, lng: 105.85 },
  });
  const pill = screen.getByRole("button", { name: /Gần bạn \(300 km\): 0 sự kiện/ });
  expect(pill).toHaveAttribute("aria-expanded", "false");
  expect(screen.queryByRole("region")).not.toBeInTheDocument();

  await userEvent.click(pill);
  expect(pill).toHaveAttribute("aria-expanded", "true");
  expect(screen.getByText("Không có thiên tai nào trong 300 km quanh bạn")).toBeInTheDocument();

  // Escape from inside the panel puts it away.
  await userEvent.tab();
  await userEvent.keyboard("{Escape}");
  expect(screen.queryByRole("region")).not.toBeInTheDocument();
  expect(pill).toHaveAttribute("aria-expanded", "false");
});

test("as a popover: an event opened on the map shows at once; closing it closes the panel", async () => {
  const onClose = vi.fn();
  renderSheet({ popover: true, events: [event("a")], totalCount: 1, selectedId: "a", onClose });
  expect(screen.getByRole("heading", { name: "Bão a" })).toBeInTheDocument();
  // The page shows the disclaimer on a wide screen, not the popover.
  expect(screen.queryByText(/chỉ mang tính tham khảo/)).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: /Toàn vùng/ }));
  expect(onClose).toHaveBeenCalled();
});
