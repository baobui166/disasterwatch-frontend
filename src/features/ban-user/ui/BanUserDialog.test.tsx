import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, expect, test, vi } from "vitest";
import { api, ApiError } from "@/shared/api";
import { i18n } from "@/shared/i18n";
import { BanUserDialog } from "./BanUserDialog";

beforeAll(async () => {
  await i18n.changeLanguage("vi");
});

afterEach(() => {
  vi.restoreAllMocks();
});

type Target = { id: string; name: string; isBanned: boolean; counts: { open: number } };
const VIET: Target = { id: "u1", name: "Trần Quốc Việt", isBanned: false, counts: { open: 2 } };

const renderDialog = (target: Target = VIET) => {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const onOpenChange = vi.fn();
  render(
    <QueryClientProvider client={client}>
      <BanUserDialog user={target} open onOpenChange={onOpenChange} />
    </QueryClientProvider>,
  );
  return { onOpenChange, user: userEvent.setup() };
};

const answer = (target: Target, rejected = 0) => ({
  user: { ...target, isBanned: !target.isBanned },
  rejected,
});

test("blocking refuses the open requests with the default reason", async () => {
  const patch = vi.spyOn(api, "patch").mockResolvedValue(answer(VIET, 2));
  const { onOpenChange, user } = renderDialog();

  expect(
    screen.getByRole("dialog", { name: "Khoá tài khoản Trần Quốc Việt?" }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("checkbox", { name: "Từ chối luôn 2 yêu cầu đang mở của người này" }),
  ).toBeChecked();
  expect(screen.getByRole("radio", { name: "Thông tin không chính xác" })).toBeChecked();
  expect(screen.getByText("Thông tin không chính xác", { selector: "span" })).toBeInTheDocument();

  await user.click(screen.getByRole("radio", { name: "Không liên lạc được" }));
  await user.type(screen.getByLabelText(/Ghi chú/), "  spam ");
  await user.click(screen.getByRole("button", { name: "Khoá và từ chối 2 yêu cầu" }));

  expect(patch).toHaveBeenCalledWith("/admin/users/u1/ban", {
    banned: true,
    rejectOpen: { reason: "unreachable", note: "spam" },
  });
  await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
});

test("unticked, it only blocks", async () => {
  const patch = vi.spyOn(api, "patch").mockResolvedValue(answer(VIET));
  const { user } = renderDialog();

  await user.click(screen.getByRole("checkbox", { name: /Từ chối luôn/ }));
  expect(screen.queryByRole("radio")).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Khoá tài khoản" }));

  expect(patch).toHaveBeenCalledWith("/admin/users/u1/ban", { banned: true });
});

test("with nothing open, the refusal part is not there", async () => {
  const idle = { ...VIET, counts: { open: 0 } };
  const patch = vi.spyOn(api, "patch").mockResolvedValue(answer(idle));
  const { user } = renderDialog(idle);

  expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  expect(screen.queryByLabelText(/Ghi chú/)).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Khoá tài khoản" }));

  expect(patch).toHaveBeenCalledWith("/admin/users/u1/ban", { banned: true });
});

test("a blocked account is unblocked in one step", async () => {
  const blocked = { ...VIET, isBanned: true };
  const patch = vi.spyOn(api, "patch").mockResolvedValue(answer(blocked));
  const { user } = renderDialog(blocked);

  expect(
    screen.getByRole("dialog", { name: "Mở khoá tài khoản Trần Quốc Việt?" }),
  ).toBeInTheDocument();
  expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Mở khoá" }));

  expect(patch).toHaveBeenCalledWith("/admin/users/u1/ban", { banned: false });
});

test("a refusal from the server keeps the dialog open", async () => {
  vi.spyOn(api, "patch").mockRejectedValue(
    new ApiError({ status: 400, message: "admin", code: "CANNOT_BAN_ADMIN" }),
  );
  const { onOpenChange, user } = renderDialog();

  await user.click(screen.getByRole("button", { name: "Khoá và từ chối 2 yêu cầu" }));

  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Khoá và từ chối 2 yêu cầu" })).toBeEnabled(),
  );
  expect(onOpenChange).not.toHaveBeenCalledWith(false);
});
