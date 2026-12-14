import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, expect, test, vi } from "vitest";
import type { AdminHelpRequest, AdminRequestDetail } from "@/entities/help-request";
import type { Team } from "@/entities/team";
import { api } from "@/shared/api";
import { i18n } from "@/shared/i18n";
import { ReviewRequest } from "./ReviewRequest";

beforeAll(async () => {
  await i18n.changeLanguage("vi");
});

afterEach(() => {
  vi.restoreAllMocks();
});

const team = (over: Partial<Team>): Team => ({
  id: "t1",
  name: "Đội Vỹ Dạ",
  leaderPhone: "0905214377",
  base: { lat: 16.47, lng: 107.6 },
  radiusKm: 5,
  categories: ["food", "evacuation", "medical"],
  active: true,
  openCount: 0,
  ...over,
});
const TEAMS = [team({}), team({ id: "t2", name: "Đội Phú Hội", openCount: 0 })];

const request = (over: Partial<AdminHelpRequest> = {}): AdminHelpRequest => ({
  id: "r1",
  category: "evacuation",
  urgency: "high",
  description: "Nước lên tới mái",
  contactName: "Nguyễn Văn Bình",
  contactPhone: "0912345678",
  location: { lat: 16.46, lng: 107.59 },
  status: "pending",
  rejectReason: null,
  senderId: "u1",
  teamId: null,
  assignedAt: null,
  duplicateOf: null,
  statusHistory: [{ status: "pending", reason: null, note: null, by: "u1", at: "2026-12-08T00:00:00Z" }],
  createdAt: "2026-12-08T00:00:00Z",
  updatedAt: "2026-12-08T00:00:00Z",
  ...over,
});

const detailOf = (req: AdminHelpRequest): AdminRequestDetail => ({
  request: req,
  sender: null,
  actors: {},
  nearby: [
    {
      id: "r2",
      category: "evacuation",
      urgency: "high",
      status: "pending",
      contactName: "Trần Thị Lan",
      createdAt: "2026-12-08T00:05:00Z",
      distanceM: 120,
    },
  ],
  teams: {
    suggestedId: "t1",
    options: [{ team: TEAMS[0], distanceM: 1200 }],
    none: null,
  },
});

const renderReview = (req = request(), onDecided = vi.fn()) => {
  vi.spyOn(api, "get").mockImplementation(async (url: string) =>
    url === "/admin/teams" ? { teams: TEAMS } : { requests: [], truncated: false },
  );
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <ReviewRequest detail={detailOf(req)} onDecided={onDecided}>
        <p>chi tiết</p>
      </ReviewRequest>
    </QueryClientProvider>,
  );
  return onDecided;
};

test("verifies with the team the system chose, and the internal note", async () => {
  const patch = vi
    .spyOn(api, "patch")
    .mockResolvedValue({ request: request({ status: "verified", teamId: "t1" }) });
  const onDecided = renderReview();
  const user = userEvent.setup();

  await user.type(screen.getByLabelText(/Ghi chú/), "đã gọi, 4 người");
  await user.click(await screen.findByRole("button", { name: /Xác minh, giao đội/ }));

  expect(patch).toHaveBeenCalledWith("/admin/help-requests/r1/status", {
    from: "pending",
    to: "verified",
    teamId: "t1",
    note: "đã gọi, 4 người",
  });
  expect(onDecided).toHaveBeenCalledWith(expect.objectContaining({ status: "verified" }));
});

test("another team can be picked before verifying", async () => {
  const patch = vi.spyOn(api, "patch").mockResolvedValue({ request: request({ status: "verified" }) });
  renderReview();
  const user = userEvent.setup();

  await user.click(await screen.findByRole("button", { name: "Đổi" }));
  await user.click(screen.getByRole("button", { name: /Đội Phú Hội/ }));
  await user.click(screen.getByRole("button", { name: /Xác minh, giao đội/ }));

  expect(patch).toHaveBeenCalledWith(
    "/admin/help-requests/r1/status",
    expect.objectContaining({ teamId: "t2" }),
  );
});

test("a team busy with another request is shown as busy and cannot be picked", async () => {
  // Đội Phú Hội is on another request: the live list of open requests says so.
  vi.spyOn(api, "get").mockImplementation(async (url: string) =>
    url === "/admin/teams"
      ? { teams: TEAMS }
      : { requests: [request({ id: "r9", status: "verified", teamId: "t2" })], truncated: false },
  );
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <ReviewRequest detail={detailOf(request())} onDecided={vi.fn()}>
        <p>chi tiết</p>
      </ReviewRequest>
    </QueryClientProvider>,
  );
  const user = userEvent.setup();

  await user.click(await screen.findByRole("button", { name: "Đổi" }));
  const busy = await screen.findByRole("button", { name: /Đội Phú Hội.*Đang bận một việc/ });
  expect(busy).toBeDisabled();
  expect(screen.getByRole("button", { name: /Đội Vỹ Dạ/ })).toBeEnabled();
});

test("refusing asks for a reason and shows the sentence the sender will read", async () => {
  const patch = vi.spyOn(api, "patch").mockResolvedValue({ request: request({ status: "rejected" }) });
  renderReview();
  const user = userEvent.setup();

  await user.click(await screen.findByRole("button", { name: /^Từ chối/ }));
  const confirm = screen.getByRole("button", { name: "Từ chối yêu cầu" });
  expect(confirm).toBeDisabled();

  await user.click(screen.getByRole("radio", { name: "Trùng yêu cầu khác" }));
  expect(screen.getByText("Người gửi sẽ thấy:")).toBeInTheDocument();
  await user.click(screen.getByRole("radio", { name: /Sơ tán, 120 m/ }));
  await user.click(confirm);

  expect(patch).toHaveBeenCalledWith("/admin/help-requests/r1/status", {
    from: "pending",
    to: "rejected",
    reason: "duplicate",
    duplicateOf: "r2",
  });
});

test("keys: V verifies, X opens the refusal and Esc goes back", async () => {
  const patch = vi.spyOn(api, "patch").mockResolvedValue({ request: request({ status: "verified" }) });
  renderReview();
  const user = userEvent.setup();
  await screen.findByRole("button", { name: /Xác minh, giao đội/ });

  await user.keyboard("x");
  expect(screen.getByRole("button", { name: "Từ chối yêu cầu" })).toBeInTheDocument();
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("button", { name: "Từ chối yêu cầu" })).not.toBeInTheDocument();

  await user.keyboard("v");
  expect(patch).toHaveBeenCalledWith(
    "/admin/help-requests/r1/status",
    expect.objectContaining({ to: "verified" }),
  );
});

test("a verified request changes team at once, and is marked done with D", async () => {
  const verified = request({ status: "verified", teamId: "t1" });
  const patch = vi.spyOn(api, "patch").mockResolvedValue({ request: verified });
  renderReview(verified);
  const user = userEvent.setup();

  await user.click(await screen.findByRole("button", { name: "Đổi" }));
  await user.click(screen.getByRole("button", { name: /Đội Phú Hội/ }));
  expect(patch).toHaveBeenCalledWith("/admin/help-requests/r1/assign", { teamId: "t2" });

  await user.keyboard("d");
  expect(patch).toHaveBeenLastCalledWith("/admin/help-requests/r1/status", {
    from: "verified",
    to: "completed",
  });
});

test("pressing V twice in a row sends the change once", async () => {
  let answer: (value: unknown) => void = () => {};
  const patch = vi.spyOn(api, "patch").mockReturnValue(new Promise((resolve) => (answer = resolve)));
  renderReview();
  const user = userEvent.setup();
  await screen.findByRole("button", { name: /Xác minh, giao đội/ });

  await user.keyboard("vv");
  answer({ request: request({ status: "verified", teamId: "t1" }) });

  expect(patch).toHaveBeenCalledTimes(1);
});

test("picking the team a verified request already has sends nothing", async () => {
  const patch = vi.spyOn(api, "patch");
  renderReview(request({ status: "verified", teamId: "t1" }));
  const user = userEvent.setup();

  await user.click(await screen.findByRole("button", { name: "Đổi" }));
  await user.click(screen.getByRole("button", { name: /Đội Vỹ Dạ/ }));

  expect(patch).not.toHaveBeenCalled();
});
