import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, expect, test, vi } from "vitest";
import { api, ApiError } from "@/shared/api";
import { i18n } from "@/shared/i18n";
import { clearUserId, getUserId } from "@/shared/session";
import { LoginForm } from "./LoginForm";

beforeAll(async () => {
  await i18n.changeLanguage("vi");
});

afterEach(() => {
  vi.restoreAllMocks();
  clearUserId();
});

const renderForm = (onSuccess = vi.fn()) => {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <LoginForm onSuccess={onSuccess} />
    </QueryClientProvider>,
  );
  return { onSuccess, client };
};

const fillAndSubmit = async (email: string, password: string) => {
  const user = userEvent.setup();
  if (email) await user.type(screen.getByLabelText("Email"), email);
  if (password) await user.type(screen.getByLabelText("Mật khẩu"), password);
  await user.click(screen.getByRole("button", { name: "Đăng nhập" }));
};

test("empty fields show what is missing, in Vietnamese", async () => {
  const post = vi.spyOn(api, "post");
  renderForm();

  await fillAndSubmit("", "");

  expect(await screen.findByText("Email không hợp lệ.")).toBeInTheDocument();
  expect(screen.getByText("Vui lòng nhập mật khẩu.")).toBeInTheDocument();
  expect(post).not.toHaveBeenCalled();
});

test("a wrong password says so, not that the session expired", async () => {
  vi.spyOn(api, "post").mockRejectedValue(
    new ApiError({ status: 401, message: "Invalid email or password" }),
  );
  renderForm();

  await fillAndSubmit("an@example.com", "Wrong@Pass1");

  expect(await screen.findByRole("alert")).toHaveTextContent("Email hoặc mật khẩu không đúng.");
});

test("any other failure shows the translated error", async () => {
  vi.spyOn(api, "post").mockRejectedValue(new ApiError({ status: 429, message: "Too many" }));
  renderForm();

  await fillAndSubmit("an@example.com", "Strong@Pass1");

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.",
  );
});

test("signing in stores the session, caches the user and reports success", async () => {
  const user = {
    _id: "u1",
    user_name: "An",
    user_email: "an@example.com",
    user_avatar: "",
    user_phone: "",
  };
  const post = vi.spyOn(api, "post").mockResolvedValue({ user });
  const { onSuccess, client } = renderForm();

  await fillAndSubmit("an@example.com", "Strong@Pass1");

  await vi.waitFor(() => expect(onSuccess).toHaveBeenCalled());
  expect(post).toHaveBeenCalledWith("/auth/login", {
    email: "an@example.com",
    password: "Strong@Pass1",
    remember: false,
  });
  expect(getUserId()).toBe("u1");
  expect(client.getQueryData(["user", "me"])).toEqual({ user });
});
