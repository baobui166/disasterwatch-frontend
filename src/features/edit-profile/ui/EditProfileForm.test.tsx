import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, expect, test, vi } from "vitest";
import { type User, userKeys } from "@/entities/user";
import { api, ApiError } from "@/shared/api";
import { i18n } from "@/shared/i18n";
import { EditProfileForm } from "./EditProfileForm";

beforeAll(async () => {
  await i18n.changeLanguage("vi");
});

afterEach(() => {
  vi.restoreAllMocks();
});

const USER: User = {
  _id: "u1",
  name: "Trần Thị Mai",
  email: "mai@example.com",
  phone: "0912345678",
  role: "citizen",
};

const renderForm = () => {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <EditProfileForm user={USER} />
    </QueryClientProvider>,
  );
  return client;
};

const save = () => userEvent.setup().click(screen.getByRole("button", { name: "Lưu thay đổi" }));

test("shows the saved name and phone, the email locked, and empty password fields", () => {
  renderForm();
  expect(screen.getByLabelText("Họ tên")).toHaveValue("Trần Thị Mai");
  expect(screen.getByLabelText("Số điện thoại")).toHaveValue("0912 345 678");
  const email = screen.getByLabelText("Email");
  expect(email).toHaveValue("mai@example.com");
  expect(email).toHaveAttribute("readonly");
  expect(email).toHaveAccessibleDescription("Dùng để đăng nhập, không đổi được");
  expect(screen.getByLabelText("Mật khẩu hiện tại")).toHaveValue("");
  // No save button until there is something to save.
  expect(screen.queryByRole("button", { name: "Lưu thay đổi" })).not.toBeInTheDocument();
});

test("save shows once both password fields are filled in, not with one alone", async () => {
  renderForm();
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Mật khẩu hiện tại"), "Old@Pass1");
  expect(screen.queryByRole("button", { name: "Lưu thay đổi" })).not.toBeInTheDocument();
  await user.type(screen.getByLabelText("Mật khẩu mới"), "N");
  expect(screen.getAllByRole("button", { name: "Lưu thay đổi" })).toHaveLength(1);
  await user.clear(screen.getByLabelText("Mật khẩu hiện tại"));
  expect(screen.queryByRole("button", { name: "Lưu thay đổi" })).not.toBeInTheDocument();
});

test("saves the name and the phone in its stored form, without any password", async () => {
  const saved = { ...USER, name: "Trần Mai", phone: "0905111222" };
  const patch = vi.spyOn(api, "patch").mockResolvedValue({ user: saved });
  const client = renderForm();
  const user = userEvent.setup();

  await user.clear(screen.getByLabelText("Họ tên"));
  await user.type(screen.getByLabelText("Họ tên"), "Trần Mai");
  await user.clear(screen.getByLabelText("Số điện thoại"));
  await user.type(screen.getByLabelText("Số điện thoại"), "+84 905 111 222");
  await save();

  expect(patch).toHaveBeenCalledWith("/auth/me", { name: "Trần Mai", phone: "0905111222" });
  expect(client.getQueryData(userKeys.me)).toEqual({ user: saved });
  expect(await screen.findByLabelText("Số điện thoại")).toHaveValue("0905 111 222");
});

test("with a new password, one request saves it with the profile, then the fields empty", async () => {
  const patch = vi.spyOn(api, "patch").mockResolvedValue({ user: USER });
  renderForm();
  const user = userEvent.setup();

  await user.type(screen.getByLabelText("Mật khẩu hiện tại"), "Old@Pass1");
  await user.type(screen.getByLabelText("Mật khẩu mới"), "Newer#Pass2");
  await save();

  expect(patch).toHaveBeenCalledTimes(1);
  expect(patch).toHaveBeenCalledWith("/auth/me", {
    name: "Trần Thị Mai",
    phone: "0912345678",
    currentPassword: "Old@Pass1",
    newPassword: "Newer#Pass2",
  });
  expect(await screen.findByLabelText("Mật khẩu mới")).toHaveValue("");
});

test.each([
  ["a wrong phone number", "", "", "Số điện thoại gồm 10 số, bắt đầu bằng 0 hoặc +84.", "12345"],
  ["a short new password", "Old@Pass1", "Ab1@", "Mật khẩu cần ít nhất 8 ký tự."],
  [
    "a weak new password",
    "Old@Pass1",
    "alllowercase",
    "Mật khẩu cần có chữ thường, chữ hoa, số và ký hiệu.",
  ],
  [
    "the email in the new password",
    "Old@Pass1",
    "Mai@example1",
    "Mật khẩu không được chứa email của bạn.",
  ],
  [
    "the same password again",
    "Old@Pass1",
    "Old@Pass1",
    "Mật khẩu mới phải khác mật khẩu hiện tại.",
  ],
])("catches %s before sending", async (_, current, next, message, phone?: string) => {
  const patch = vi.spyOn(api, "patch");
  renderForm();
  const user = userEvent.setup();
  if (phone) {
    await user.clear(screen.getByLabelText("Số điện thoại"));
    await user.type(screen.getByLabelText("Số điện thoại"), phone);
  }
  if (current) await user.type(screen.getByLabelText("Mật khẩu hiện tại"), current);
  if (next) await user.type(screen.getByLabelText("Mật khẩu mới"), next);
  await save();
  expect(await screen.findByText(message)).toBeInTheDocument();
  expect(patch).not.toHaveBeenCalled();
});

test("a wrong current password is shown under that field, and Cancel puts everything back", async () => {
  vi.spyOn(api, "patch").mockRejectedValue(
    new ApiError({ status: 400, message: "Current password is incorrect", code: "WRONG_PASSWORD" }),
  );
  renderForm();
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Mật khẩu hiện tại"), "Wrong@Pass1");
  await user.type(screen.getByLabelText("Mật khẩu mới"), "Newer#Pass2");
  await save();

  expect(await screen.findByLabelText("Mật khẩu hiện tại")).toHaveAccessibleDescription(
    "Mật khẩu hiện tại không đúng.",
  );
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Huỷ" }));
  expect(screen.getByLabelText("Mật khẩu hiện tại")).toHaveValue("");
  expect(screen.getByLabelText("Mật khẩu mới")).toHaveValue("");
});
