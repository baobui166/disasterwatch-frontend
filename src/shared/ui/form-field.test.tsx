import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, expect, test } from "vitest";
import { i18n } from "@/shared/i18n";
import { FormField } from "./form-field";

beforeAll(async () => {
  await i18n.changeLanguage("vi");
});

test("a password field can show what was typed, and hide it again", async () => {
  const user = userEvent.setup();
  render(<FormField id="pw" label="Mật khẩu" type="password" defaultValue="secret" />);
  const input = screen.getByLabelText("Mật khẩu");
  const toggle = screen.getByRole("button", { name: "Hiện mật khẩu" });
  expect(input).toHaveAttribute("type", "password");
  expect(toggle).toHaveAttribute("aria-pressed", "false");

  await user.click(toggle);
  expect(input).toHaveAttribute("type", "text");
  expect(toggle).toHaveAttribute("aria-pressed", "true");

  await user.click(toggle);
  expect(input).toHaveAttribute("type", "password");
});

test("other fields have no such button", () => {
  render(<FormField id="email" label="Email" type="email" />);
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});
