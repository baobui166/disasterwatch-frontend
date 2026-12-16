import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { addToOutbox, type NewHelpRequest } from "@/entities/help-request";
import { api } from "@/shared/api";
import { STORAGE_KEYS } from "@/shared/config";
import { i18n } from "@/shared/i18n";
import { clearUserId, getUserId, setUserId } from "@/shared/session";
import { setLogoutConfirmOpen } from "../model/confirm";
import { LogoutButton } from "./LogoutButton";
import { LogoutConfirm } from "./LogoutConfirm";

const BODY: NewHelpRequest = {
  category: "food",
  urgency: "medium",
  description: "Hết gạo",
  contactName: "Mai",
  contactPhone: "0912345678",
  location: { lat: 16.05, lng: 108.2 },
};

beforeAll(async () => {
  await i18n.changeLanguage("vi");
});

beforeEach(() => {
  setUserId("u1");
});

afterEach(() => {
  setLogoutConfirmOpen(false);
  clearUserId();
  window.localStorage.clear();
  vi.restoreAllMocks();
});

function show() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LogoutButton />
      <LogoutConfirm />
    </QueryClientProvider>,
  );
}

test("with a request waiting, sign-out asks first; cancelling keeps the session", async () => {
  const post = vi.spyOn(api, "post").mockResolvedValue({ data: {} });
  addToOutbox("u1", BODY);
  show();

  await userEvent.click(screen.getByRole("button", { name: "Đăng xuất" }));
  const dialog = screen.getByRole("dialog");
  expect(dialog).toHaveTextContent("Còn 1 yêu cầu chưa gửi. Đăng xuất sẽ xoá yêu cầu này.");

  await userEvent.click(within(dialog).getByRole("button", { name: "Huỷ" }));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(post).not.toHaveBeenCalled();
  expect(getUserId()).toBe("u1");
});

test("agreeing signs out and the waiting request is gone", async () => {
  const post = vi.spyOn(api, "post").mockResolvedValue({ data: {} });
  addToOutbox("u1", BODY);
  show();

  await userEvent.click(screen.getByRole("button", { name: "Đăng xuất" }));
  await userEvent.click(
    within(screen.getByRole("dialog")).getByRole("button", { name: "Vẫn đăng xuất" }),
  );
  await waitFor(() => expect(getUserId()).toBeNull());
  expect(post).toHaveBeenCalledTimes(1);
  expect(window.localStorage.getItem(STORAGE_KEYS.outbox("u1"))).toBeNull();
});

test("with nothing waiting, sign-out does not ask", async () => {
  const post = vi.spyOn(api, "post").mockResolvedValue({ data: {} });
  show();
  await userEvent.click(screen.getByRole("button", { name: "Đăng xuất" }));
  expect(screen.queryByRole("dialog")).toBeNull();
  await waitFor(() => expect(getUserId()).toBeNull());
  expect(post).toHaveBeenCalledTimes(1);
});
