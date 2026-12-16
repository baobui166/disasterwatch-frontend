import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, expect, test, vi } from "vitest";
import { i18n } from "@/shared/i18n";
import { Toaster } from "@/shared/ui";
import { UpdatePrompt } from "./UpdatePrompt";

const updateServiceWorker = vi.fn();

beforeAll(async () => {
  await i18n.changeLanguage("vi");
});

vi.mock("virtual:pwa-register/react", () => ({
  useRegisterSW: () => ({
    needRefresh: [true, vi.fn()],
    offlineReady: [false, vi.fn()],
    updateServiceWorker,
  }),
}));

test("shows a reload toast when a new version waits, and reloads on tap", async () => {
  render(
    <>
      <UpdatePrompt />
      <Toaster />
    </>,
  );

  expect(await screen.findByText(/Có bản mới/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Tải lại" }));
  expect(updateServiceWorker).toHaveBeenCalledWith(true);
});
