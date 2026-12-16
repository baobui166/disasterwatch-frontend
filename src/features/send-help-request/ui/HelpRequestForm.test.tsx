import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, expect, test, vi } from "vitest";
import { api, ApiError } from "@/shared/api";
import { i18n } from "@/shared/i18n";
import { HelpRequestForm } from "./HelpRequestForm";

beforeAll(async () => {
  await i18n.changeLanguage("vi");
});

afterEach(() => {
  vi.restoreAllMocks();
});

const location = { lat: 16.0544, lng: 108.2022 };

const renderForm = ({ canSend = true, contactPhone = "0905123456" } = {}) => {
  const onSent = vi.fn();
  const onLimit = vi.fn();
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <HelpRequestForm
        location={location}
        canSend={canSend}
        defaults={{ contactName: "Nguyễn Văn An", contactPhone }}
        accountHasPhone
        onSent={onSent}
        onLimit={onLimit}
      />
    </QueryClientProvider>,
  );
  return { onSent, onLimit };
};

const fillAndSend = async () => {
  const user = userEvent.setup();
  await user.click(screen.getByLabelText("Sơ tán"));
  await user.click(screen.getByLabelText("Cao"));
  await user.type(screen.getByLabelText("Mô tả"), "Nước lên tới mái, 3 người kẹt trên gác");
  await user.click(screen.getByRole("button", { name: "Gửi yêu cầu" }));
};

test("an empty form says what is missing and sends nothing", async () => {
  const post = vi.spyOn(api, "post");
  renderForm({ contactPhone: "" });

  await userEvent.setup().click(screen.getByRole("button", { name: "Gửi yêu cầu" }));

  expect(await screen.findByText("Chọn loại nhu cầu")).toBeInTheDocument();
  expect(screen.getByText("Chọn mức khẩn cấp")).toBeInTheDocument();
  expect(screen.getByText("Nhập mô tả")).toBeInTheDocument();
  expect(screen.getByText("Nhập số điện thoại")).toBeInTheDocument();
  expect(post).not.toHaveBeenCalled();
});

test("a phone that is not Vietnamese is refused", async () => {
  const post = vi.spyOn(api, "post");
  renderForm({ contactPhone: "12345" });

  await fillAndSend();

  expect(
    await screen.findByText("Số điện thoại gồm 10 số, bắt đầu bằng 0 hoặc +84"),
  ).toBeInTheDocument();
  expect(post).not.toHaveBeenCalled();
});

test("sends the pin and the fields, with the phone normalized", async () => {
  const request = { id: "r1" };
  const post = vi.spyOn(api, "post").mockResolvedValue({ request });
  const { onSent } = renderForm({ contactPhone: "+84 905 123 456" });

  await fillAndSend();

  await vi.waitFor(() => expect(onSent).toHaveBeenCalledWith(request));
  expect(post).toHaveBeenCalledWith("/help-requests", {
    category: "evacuation",
    urgency: "high",
    description: "Nước lên tới mái, 3 người kẹt trên gác",
    contactName: "Nguyễn Văn An",
    contactPhone: "0905123456",
    location,
    clientRequestId: expect.any(String),
    queuedAt: expect.any(String),
  });
});

test("a pin too far out blocks sending", async () => {
  const post = vi.spyOn(api, "post");
  renderForm({ canSend: false });

  await fillAndSend();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Hãy phóng to bản đồ và ghim đúng chỗ trước khi gửi",
  );
  expect(post).not.toHaveBeenCalled();
});

test("the open-request limit is handed to the page, not shown as an error", async () => {
  vi.spyOn(api, "post").mockRejectedValue(
    new ApiError({ status: 409, message: "Limit", code: "OPEN_REQUESTS_LIMIT" }),
  );
  const { onLimit, onSent } = renderForm();

  await fillAndSend();

  await vi.waitFor(() => expect(onLimit).toHaveBeenCalled());
  expect(onSent).not.toHaveBeenCalled();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("any other failure shows the translated error", async () => {
  vi.spyOn(api, "post").mockRejectedValue(new ApiError({ status: 429, message: "Too many" }));
  renderForm();

  await fillAndSend();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.",
  );
});
