import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import {
  addToOutbox,
  type HelpRequest,
  readOutbox,
  removeFromOutbox,
  updateOutboxItem,
} from "@/entities/help-request";
import { flushOutbox } from "@/features/send-help-request";
import { api, ApiError } from "@/shared/api";
import { i18n } from "@/shared/i18n";
import { clearUserId, setUserId } from "@/shared/session";
import { NewRequestPage } from "./NewRequestPage";

const PLACE = { lat: 16.0544, lng: 108.2022 };

vi.mock("./PinMap", async () => {
  const { useEffect, useImperativeHandle } = await import("react");
  type Place = { lat: number; lng: number };
  return {
    PIN_ZOOM: 17,
    PinMap: ({
      onPinChange,
      ref,
    }: {
      onPinChange: (place: Place, zoom: number) => void;
      ref?: React.Ref<{ goTo: (place: Place, zoom?: number) => void }>;
    }) => {
      useImperativeHandle(ref, () => ({
        goTo: (place: Place, zoom?: number) => onPinChange(place, zoom ?? 17),
      }));
      useEffect(() => onPinChange({ lat: 16.0544, lng: 108.2022 }, 17), [onPinChange]);
      return <div data-testid="map" />;
    },
  };
});

type Location = {
  status: "idle" | "locating" | "located" | "denied" | "unavailable";
  position: { lat: number; lng: number } | null;
  accuracyM: number | null;
};
let location: Location;
vi.mock("@/features/locate-user", () => ({
  useUserLocation: () => ({ ...location, locate: () => {} }),
}));

let onLine = true;

beforeAll(async () => {
  await i18n.changeLanguage("vi");
});

beforeEach(() => {
  onLine = true;
  vi.spyOn(navigator, "onLine", "get").mockImplementation(() => onLine);
  location = { status: "located", position: PLACE, accuracyM: 8 };
  setUserId("u1");
});

afterEach(() => {
  cleanup(); // unmount first: the form keeps its last keys as a draft on the way out
  vi.restoreAllMocks();
  for (const item of readOutbox("u1")) removeFromOutbox("u1", item.clientRequestId);
  clearUserId();
  window.localStorage.clear();
});

const request = (over: Partial<HelpRequest> = {}): HelpRequest => ({
  id: "r1",
  category: "medical",
  urgency: "high",
  description: "x",
  contactName: "Nguyễn Văn An",
  contactPhone: "0905123456",
  location: PLACE,
  status: "pending",
  rejectReason: null,
  clientRequestId: null,
  team: null,
  statusHistory: [],
  createdAt: "2026-12-16T03:00:00Z",
  updatedAt: "2026-12-16T03:00:00Z",
  ...over,
});

function open({ me = true, open: openCount = 0, path = "/requests/new" } = {}) {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false } },
  });
  if (me) {
    client.setQueryData(["user", "me"], {
      user: { id: "u1", name: "Nguyễn Văn An", phone: "0905123456", role: "citizen" },
    });
  } else {
    vi.spyOn(api, "get").mockRejectedValue(new ApiError({ status: 0, message: "offline" }));
  }
  client.setQueryData(["help-requests", "mine"], {
    requests: Array.from({ length: openCount }, (_, i) => request({ id: `r${i}` })),
    openLimit: 5,
  });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <NewRequestPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

async function toForm() {
  const user = userEvent.setup();
  await user.click(await screen.findByRole("button", { name: "Đúng vị trí này" }));
  return user;
}

async function fillAndSend(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByLabelText("Y tế"));
  await user.click(screen.getByLabelText("Cao"));
  await user.type(screen.getByLabelText("Mô tả"), "Bà ngoại bị ngã");
  await user.click(screen.getByRole("button", { name: "Gửi yêu cầu" }));
}

test("offline without GPS: Send is off and the GPS line and call buttons show", async () => {
  onLine = false;
  location = { status: "unavailable", position: null, accuracyM: null };
  open();
  const user = await toForm();

  const line = screen.getByText("Bật định vị để gửi khi mất mạng");
  // The numbers right by it, not only in the disclaimer at the foot of the form.
  expect(within(line.parentElement!).getByRole("link", { name: /^113/ })).toHaveAttribute(
    "href",
    "tel:113",
  );
  await fillAndSend(user);
  expect(readOutbox("u1")).toEqual([]);
  expect(await screen.findByRole("alert")).toHaveTextContent("Bật định vị để gửi khi mất mạng");
});

test("offline with GPS: shows accuracy and Send works", async () => {
  onLine = false;
  location = { status: "located", position: PLACE, accuracyM: 12.4 };
  const post = vi.spyOn(api, "post");
  open();
  const user = await toForm();

  expect(screen.getByText("Vị trí theo GPS, sai số khoảng 12 m")).toBeInTheDocument();
  await fillAndSend(user);

  expect(await screen.findByText("Đã lưu yêu cầu, chưa gửi được")).toBeInTheDocument();
  expect(readOutbox("u1")).toHaveLength(1);
  expect(post).not.toHaveBeenCalled();
});

test("offline with no cached account: the form still shows with empty name and phone", async () => {
  onLine = false;
  open({ me: false });
  await toForm();

  expect(screen.getByLabelText("Tên người cần giúp")).toHaveValue("");
  expect(screen.getByLabelText("SĐT liên hệ")).toHaveValue("");
});

test("queued items count toward the open limit", async () => {
  addToOutbox("u1", {
    category: "food",
    urgency: "low",
    description: "x",
    contactName: "An",
    contactPhone: "0905123456",
    location: PLACE,
  });
  open({ open: 4 });

  expect(await screen.findByText("Bạn đang có 5 yêu cầu chưa xong")).toBeInTheDocument();
});

test("the queued screen turns into the sent screen when the runner sends it", async () => {
  onLine = false;
  open();
  const user = await toForm();
  await fillAndSend(user);
  await screen.findByText("Đã lưu yêu cầu, chưa gửi được");
  expect(screen.getByRole("link", { name: "Sửa" })).toBeInTheDocument();

  onLine = true;
  vi.spyOn(api, "post").mockResolvedValue({ request: request() });
  await act(() => flushOutbox("u1"));

  expect(await screen.findByText("Đã gửi yêu cầu")).toBeInTheDocument();
});

test("no Edit on the queued screen once a send was tried", async () => {
  vi.spyOn(api, "post").mockRejectedValue(new ApiError({ status: 0, message: "Network Error" }));
  open();
  const user = await toForm();
  await fillAndSend(user);

  expect(await screen.findByText("Đã lưu yêu cầu, chưa gửi được")).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Sửa" })).not.toBeInTheDocument();
  expect(
    screen.getByText("Yêu cầu có thể đã tới. App sẽ kiểm tra khi có mạng."),
  ).toBeInTheDocument();
});

test("cancelling on the queued screen drops an item never tried", async () => {
  onLine = false;
  open();
  const user = await toForm();
  await fillAndSend(user);
  await screen.findByText("Đã lưu yêu cầu, chưa gửi được");

  await user.click(screen.getByRole("button", { name: "Huỷ yêu cầu" }));
  await user.click(screen.getByRole("button", { name: "Huỷ yêu cầu chưa gửi" }));

  expect(readOutbox("u1")).toEqual([]);
  expect(await screen.findByText("Đã huỷ yêu cầu chưa gửi")).toBeInTheDocument();
});

const QUEUED = {
  category: "food",
  urgency: "low",
  description: "Hết gạo",
  contactName: "Nguyễn Văn An",
  contactPhone: "0905123456",
  location: PLACE,
} as const;

test("?edit= opens the form on that waiting request, even at the open limit", async () => {
  const item = addToOutbox("u1", QUEUED);
  open({ open: 4, path: `/requests/new?edit=${item.clientRequestId}` });

  expect(await screen.findByLabelText("Mô tả")).toHaveValue("Hết gạo");
  expect(screen.queryByText(/yêu cầu chưa xong/)).not.toBeInTheDocument();
});

test("?edit= with a request that was already tried opens an empty form", async () => {
  const item = addToOutbox("u1", QUEUED);
  updateOutboxItem("u1", item.clientRequestId, { attempts: 1 });
  open({ path: `/requests/new?edit=${item.clientRequestId}` });

  await toForm();
  expect(screen.getByLabelText("Mô tả")).toHaveValue("");
});

test("offline, the page says so under its bar", async () => {
  onLine = false;
  open();
  expect(await screen.findByText(/^Đang mất mạng ·/)).toBeInTheDocument();
});
