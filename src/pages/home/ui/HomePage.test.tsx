import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import type { DisasterEvent } from "@/entities/event";
import { api, ApiError } from "@/shared/api";
import { i18n } from "@/shared/i18n";
import { HomePage } from "./HomePage";

// Leaflet cannot draw in jsdom: the map is replaced by one button per marker.
vi.mock("@/widgets/disaster-map", () => ({
  DisasterMap: ({
    events,
    onSelect,
  }: {
    events: DisasterEvent[];
    onSelect: (id: string) => void;
  }) => (
    <div data-testid="map">
      {events.map((e) => (
        <button key={e.id} type="button" onClick={() => onSelect(e.id)}>
          marker {e.id}
        </button>
      ))}
    </div>
  ),
  MapLegend: ({ hidden }: { hidden: { level: string; count: number }[] }) => (
    <p>legend hidden {hidden.map((h) => `${h.level}:${h.count}`).join(",")}</p>
  ),
}));

const event = (id: string, alertLevel: DisasterEvent["alertLevel"]): DisasterEvent => ({
  id,
  source: "gdacs",
  type: "flood",
  alertLevel,
  title: `Lũ ${id}`,
  description: null,
  country: null,
  severity: null,
  location: { type: "Point", coordinates: [106, 16] },
  zones: [],
  startedAt: "2026-11-19T00:00:00Z",
  endedAt: null,
  sourceUpdatedAt: "2026-11-19T00:00:00Z",
  sourceUrl: null,
});

beforeAll(async () => {
  await i18n.changeLanguage("vi");
});
beforeEach(() => {
  // The person refuses to share their location.
  vi.stubGlobal("navigator", {
    ...navigator,
    permissions: { query: vi.fn().mockResolvedValue({ state: "denied" }) },
    geolocation: { getCurrentPosition: vi.fn() },
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const mockApi = (events: Promise<unknown>) =>
  vi.spyOn(api, "get").mockImplementation((url: string) => {
    if (url === "/events") return events as never;
    if (url === "/events/meta/last-sync")
      return Promise.resolve({
        sources: [
          {
            source: "usgs",
            ok: true,
            lastSuccessAt: "2026-11-20T03:00:00Z",
            lastAttemptAt: "2026-11-20T03:00:00Z",
          },
          {
            source: "gdacs",
            ok: true,
            lastSuccessAt: "2026-11-20T03:00:00Z",
            lastAttemptAt: "2026-11-20T03:00:00Z",
          },
        ],
      }) as never;
    return Promise.reject(new Error(`unexpected ${url}`)) as never;
  });

const renderHome = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <MemoryRouter initialEntries={["/"]}>
        <HomePage />
      </MemoryRouter>
    </QueryClientProvider>,
  );

test("without a location: the whole region, events without a level hidden and counted", async () => {
  mockApi(
    Promise.resolve({
      events: [event("r", "red"), event("g", "green"), event("u", "unknown")],
      truncated: false,
    }),
  );
  renderHome();

  expect(await screen.findByRole("button", { name: "marker r" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "marker g" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "marker u" })).not.toBeInTheDocument();
  expect(screen.getByText("legend hidden unknown:1")).toBeInTheDocument();
  expect(await screen.findByRole("button", { name: "Dùng vị trí của tôi" })).toBeInTheDocument();
  expect(screen.getByText("Toàn vùng: 2 sự kiện")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "SOS" })).toBeInTheDocument();
});

test("tapping a marker opens the event in the sheet", async () => {
  mockApi(Promise.resolve({ events: [event("r", "red"), event("g", "green")], truncated: false }));
  renderHome();
  await userEvent.click(await screen.findByRole("button", { name: "marker r" }));
  expect(await screen.findByRole("heading", { name: "Lũ r" })).toBeInTheDocument();
});

test("backend down: an error with retry, and the map, SOS and emergency numbers stay", async () => {
  mockApi(Promise.reject(new ApiError({ status: 0, message: "Network Error" })));
  renderHome();

  expect(await screen.findByText("Không tải được dữ liệu")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Thử lại" })).toBeInTheDocument();
  expect(screen.getByTestId("map")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "SOS" })).toBeInTheDocument();
  expect(screen.getAllByRole("link").some((a) => a.getAttribute("href") === "tel:113")).toBe(true);
});
