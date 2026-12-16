import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, expect, test, vi } from "vitest";
import { type HelpRequest, helpRequestKeys } from "@/entities/help-request";
import { api, ApiError } from "@/shared/api";
import { i18n } from "@/shared/i18n";
import { CancelRequest } from "./CancelRequest";

beforeAll(async () => {
  await i18n.changeLanguage("vi");
});

afterEach(() => {
  vi.restoreAllMocks();
});

const request: HelpRequest = {
  id: "r1",
  category: "evacuation",
  urgency: "high",
  description: "Nước lên",
  contactName: "Bình",
  contactPhone: "0912345678",
  location: { lat: 16, lng: 108 },
  status: "pending",
  rejectReason: null,
  clientRequestId: null,
  team: null,
  statusHistory: [],
  createdAt: "2026-12-08T00:00:00Z",
  updatedAt: "2026-12-08T00:00:00Z",
};

const renderIt = () => {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  client.setQueryData(helpRequestKeys.mine, { requests: [request], openLimit: 5 });
  const onCancelled = vi.fn();
  render(
    <QueryClientProvider client={client}>
      <CancelRequest request={request} onCancelled={onCancelled} />
    </QueryClientProvider>,
  );
  return { client, onCancelled };
};

test("asks once more, and 'keep it' cancels nothing", async () => {
  const patch = vi.spyOn(api, "patch");
  renderIt();
  const user = userEvent.setup();

  await user.click(screen.getByRole("button", { name: "Huỷ yêu cầu" }));
  expect(await screen.findByRole("dialog", { name: 'Huỷ yêu cầu "Sơ tán"?' })).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Giữ lại" }));

  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(patch).not.toHaveBeenCalled();
});

test("confirming cancels it and puts the cancelled request in the list", async () => {
  const cancelled = { ...request, status: "cancelled" as const };
  const patch = vi.spyOn(api, "patch").mockResolvedValue({ request: cancelled });
  const { client, onCancelled } = renderIt();
  const user = userEvent.setup();

  await user.click(screen.getByRole("button", { name: "Huỷ yêu cầu" }));
  const dialog = await screen.findByRole("dialog");
  await user.click(dialog.querySelector("button.bg-destructive") as HTMLElement);

  await waitFor(() => expect(onCancelled).toHaveBeenCalledWith(cancelled));
  expect(patch).toHaveBeenCalledWith("/help-requests/r1/cancel");
  expect(
    client.getQueryData<{ requests: HelpRequest[] }>(helpRequestKeys.mine)?.requests[0].status,
  ).toBe("cancelled");
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
});

test("a request closed meanwhile says so and refreshes the list", async () => {
  vi.spyOn(api, "patch").mockRejectedValue(
    new ApiError({ status: 409, message: "closed", code: "REQUEST_NOT_OPEN" }),
  );
  const { client } = renderIt();
  const invalidate = vi.spyOn(client, "invalidateQueries");
  const user = userEvent.setup();

  await user.click(screen.getByRole("button", { name: "Huỷ yêu cầu" }));
  const dialog = await screen.findByRole("dialog");
  await user.click(dialog.querySelector("button.bg-destructive") as HTMLElement);

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Yêu cầu này đã đóng nên không thay đổi được nữa.",
  );
  expect(invalidate).toHaveBeenCalledWith({ queryKey: helpRequestKeys.mine });
});
