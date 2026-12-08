import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeAll, expect, test } from "vitest";
import { i18n } from "@/shared/i18n";
import { SosButton } from "./SosButton";

beforeAll(async () => {
  await i18n.changeLanguage("vi");
});

test("SOS opens the emergency call dialog with the three numbers", async () => {
  const user = userEvent.setup();
  render(<SosButton />, { wrapper: MemoryRouter });

  await user.click(screen.getByRole("button", { name: "SOS" }));

  const dialog = await screen.findByRole("dialog", { name: "Gọi khẩn cấp" });
  const hrefs = [...dialog.querySelectorAll("a")].map((a) => a.getAttribute("href"));
  expect(hrefs.slice(0, 3)).toEqual(["tel:113", "tel:114", "tel:115"]);
  expect(screen.getByRole("link", { name: "Gửi yêu cầu hỗ trợ" })).toHaveAttribute(
    "href",
    "/requests/new",
  );
});

test("Escape closes it", async () => {
  const user = userEvent.setup();
  render(<SosButton />, { wrapper: MemoryRouter });
  await user.click(screen.getByRole("button", { name: "SOS" }));
  await screen.findByRole("dialog");
  await user.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
});
