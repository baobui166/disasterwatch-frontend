import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import {
  addToOutbox,
  type OutboxItem,
  readOutbox,
  removeFromOutbox,
} from "@/entities/help-request";
import { api, ApiError } from "@/shared/api";
import { STORAGE_KEYS } from "@/shared/config";
import { i18n } from "@/shared/i18n";
import { setUserId } from "@/shared/session";
import { readDraft, saveDraft } from "../model/draft";
import { type FormOutcome, HelpRequestForm } from "./HelpRequestForm";

beforeAll(async () => {
  await i18n.changeLanguage("vi");
});

let onLine = true;
beforeEach(() => {
  setUserId("u1"); // the form is only shown to the account signed in
  onLine = true;
  vi.spyOn(navigator, "onLine", "get").mockImplementation(() => onLine);
});

afterEach(() => {
  cleanup(); // unmount first: the form keeps its last keys as a draft on the way out
  vi.useRealTimers();
  vi.restoreAllMocks();
  for (const item of readOutbox("u1")) removeFromOutbox("u1", item.clientRequestId);
  window.localStorage.clear();
});

const location = { lat: 16.0544, lng: 108.2022 };

const renderForm = ({
  canSend = true,
  contactPhone = "0905123456",
  editing,
}: { canSend?: boolean; contactPhone?: string; editing?: OutboxItem } = {}) => {
  const onOutcome = vi.fn<(outcome: FormOutcome) => void>();
  const view = render(
    <HelpRequestForm
      userId="u1"
      location={location}
      canSend={canSend}
      defaults={{ contactName: "Nguyễn Văn An", contactPhone }}
      accountHasPhone
      editing={editing}
      onOutcome={onOutcome}
    />,
  );
  return { onOutcome, ...view };
};

const fill = async () => {
  const user = userEvent.setup();
  await user.click(screen.getByLabelText("Sơ tán"));
  await user.click(screen.getByLabelText("Cao"));
  await user.type(screen.getByLabelText("Mô tả"), "Nước lên tới mái, 3 người kẹt trên gác");
  return user;
};

const fillAndSend = async () => {
  const user = await fill();
  await user.click(screen.getByRole("button", { name: "Gửi yêu cầu" }));
};

const BODY = {
  category: "evacuation",
  urgency: "high",
  description: "Nước lên tới mái, 3 người kẹt trên gác",
  contactName: "Nguyễn Văn An",
  contactPhone: "0905123456",
  location,
} as const;

test("an empty form says what is missing and sends nothing", async () => {
  const post = vi.spyOn(api, "post");
  renderForm({ contactPhone: "" });

  await userEvent.setup().click(screen.getByRole("button", { name: "Gửi yêu cầu" }));

  expect(await screen.findByText("Chọn loại nhu cầu")).toBeInTheDocument();
  expect(screen.getByText("Chọn mức khẩn cấp")).toBeInTheDocument();
  expect(screen.getByText("Nhập mô tả")).toBeInTheDocument();
  expect(screen.getByText("Nhập số điện thoại")).toBeInTheDocument();
  expect(post).not.toHaveBeenCalled();
  expect(readOutbox("u1")).toEqual([]);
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

test("a pin too far out blocks sending", async () => {
  const post = vi.spyOn(api, "post");
  renderForm({ canSend: false });

  await fillAndSend();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Hãy phóng to bản đồ và ghim đúng chỗ trước khi gửi",
  );
  expect(post).not.toHaveBeenCalled();
  expect(readOutbox("u1")).toEqual([]);
});

test("offline: Send puts the request in the outbox and reports queued, no API call", async () => {
  onLine = false;
  const post = vi.spyOn(api, "post");
  const { onOutcome } = renderForm();

  await fillAndSend();

  await vi.waitFor(() => expect(onOutcome).toHaveBeenCalled());
  const [item] = readOutbox("u1");
  expect(item.body).toEqual(BODY);
  expect(onOutcome).toHaveBeenCalledWith({ kind: "queued", item });
  expect(post).not.toHaveBeenCalled();
});

test("online: Send goes out at once and reports sent; the outbox is empty after", async () => {
  const request = { id: "r1", contactPhone: "0905123456" };
  const post = vi.spyOn(api, "post").mockResolvedValue({ request });
  const { onOutcome } = renderForm({ contactPhone: "+84 905 123 456" });

  await fillAndSend();

  await vi.waitFor(() => expect(onOutcome).toHaveBeenCalledWith({ kind: "sent", request }));
  expect(post).toHaveBeenCalledWith("/help-requests", {
    ...BODY,
    clientRequestId: expect.any(String),
    queuedAt: expect.any(String),
  });
  expect(readOutbox("u1")).toEqual([]);
});

test("online but the call fails on the network: reports queued and the item has attempts 1", async () => {
  vi.spyOn(api, "post").mockRejectedValue(new ApiError({ status: 0, message: "Network Error" }));
  const { onOutcome } = renderForm();

  await fillAndSend();

  await vi.waitFor(() => expect(onOutcome).toHaveBeenCalled());
  const [item] = readOutbox("u1");
  expect(item.attempts).toBe(1);
  expect(onOutcome).toHaveBeenCalledWith({
    kind: "queued",
    item: expect.objectContaining({ clientRequestId: item.clientRequestId }),
  });
});

test("409 limit reports limit", async () => {
  vi.spyOn(api, "post").mockRejectedValue(
    new ApiError({
      status: 409,
      message: "Limit",
      code: "OPEN_REQUESTS_LIMIT",
      details: { limit: 5 },
    }),
  );
  const { onOutcome } = renderForm();

  await fillAndSend();

  await vi.waitFor(() => expect(onOutcome).toHaveBeenCalledWith({ kind: "limit", limit: 5 }));
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(readOutbox("u1")).toEqual([]);
});

test("400 keeps the form with the server's message", async () => {
  vi.spyOn(api, "post").mockRejectedValue(
    new ApiError({ status: 400, message: "Bad", code: "VALIDATION_ERROR" }),
  );
  const { onOutcome } = renderForm();

  await fillAndSend();

  expect(await screen.findByRole("alert")).toBeInTheDocument();
  expect(onOutcome).not.toHaveBeenCalled();
  expect(screen.getByLabelText("Mô tả")).toHaveValue("Nước lên tới mái, 3 người kẹt trên gác");
  expect(readOutbox("u1")).toEqual([]);
});

test("403 shows the error and drops the item", async () => {
  vi.spyOn(api, "post").mockRejectedValue(
    new ApiError({ status: 403, message: "Banned", code: "ACCOUNT_BANNED" }),
  );
  const { onOutcome } = renderForm();

  await fillAndSend();

  expect(await screen.findByRole("alert")).toBeInTheDocument();
  expect(onOutcome).not.toHaveBeenCalled();
  expect(readOutbox("u1")).toEqual([]);
});

test("typing saves a draft after 500 ms; reopening the form fills it back", async () => {
  const { unmount } = renderForm();
  await fill();

  await vi.waitFor(
    () =>
      expect(readDraft("u1")?.values.description).toBe("Nước lên tới mái, 3 người kẹt trên gác"),
    { timeout: 2000 },
  );
  expect(readDraft("u1")).toMatchObject({
    values: { category: "evacuation", urgency: "high" },
    location,
  });
  unmount();

  renderForm();
  expect(screen.getByLabelText("Mô tả")).toHaveValue("Nước lên tới mái, 3 người kẹt trên gác");
  expect(screen.getByLabelText("Sơ tán")).toBeChecked();
  expect(screen.getByRole("button", { name: "Xoá nháp" })).toBeInTheDocument();
});

test("no draft is saved before 500 ms without typing", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  renderForm();
  const box = screen.getByLabelText("Mô tả");
  act(() => {
    box.focus();
  });
  await act(async () => {
    const { fireEvent } = await import("@testing-library/react");
    fireEvent.input(box, { target: { value: "Nước" } });
  });
  await act(() => vi.advanceTimersByTimeAsync(499));
  expect(readDraft("u1")).toBeNull();
  await act(() => vi.advanceTimersByTimeAsync(1));
  expect(readDraft("u1")?.values.description).toBe("Nước");
});

test("a draft older than 30 minutes shows the check-again line; it still sends", async () => {
  onLine = false;
  const saved = new Date(Date.now() - 31 * 60_000);
  saveDraft(
    "u1",
    { values: { category: "medical", urgency: "low", description: "Cần thuốc" }, location },
    saved,
  );
  const { onOutcome } = renderForm();

  const time = saved.toLocaleTimeString("vi", { hour: "2-digit", minute: "2-digit" });
  expect(
    screen.getByText(`Bản nháp từ ${time}. Kiểm tra lại thông tin trước khi gửi.`),
  ).toBeInTheDocument();

  await userEvent.setup().click(screen.getByRole("button", { name: "Gửi yêu cầu" }));
  await vi.waitFor(() => expect(onOutcome).toHaveBeenCalled());
});

test("a fresh draft shows no check-again line", () => {
  saveDraft("u1", { values: { description: "Cần thuốc" }, location });
  renderForm();
  expect(screen.queryByText(/Kiểm tra lại thông tin/)).not.toBeInTheDocument();
});

test("Send clears the draft", async () => {
  onLine = false;
  const { onOutcome } = renderForm();
  await fillAndSend();
  await vi.waitFor(() => expect(onOutcome).toHaveBeenCalled());
  await new Promise((resolve) => setTimeout(resolve, 600)); // past any pending save
  expect(readDraft("u1")).toBeNull();
});

test("Clear draft empties the form", async () => {
  saveDraft("u1", { values: { category: "medical", description: "Cần thuốc" }, location });
  renderForm();
  expect(screen.getByLabelText("Mô tả")).toHaveValue("Cần thuốc");

  await userEvent.setup().click(screen.getByRole("button", { name: "Xoá nháp" }));

  expect(screen.getByLabelText("Mô tả")).toHaveValue("");
  expect(screen.getByLabelText("Y tế")).not.toBeChecked();
  expect(screen.getByLabelText("Tên người cần giúp")).toHaveValue("Nguyễn Văn An");
  expect(screen.queryByRole("button", { name: "Xoá nháp" })).not.toBeInTheDocument();
  await new Promise((resolve) => setTimeout(resolve, 600));
  expect(readDraft("u1")).toBeNull();
});

test("editing an item keeps its clientRequestId and does not add a second item", async () => {
  onLine = false;
  const item = addToOutbox("u1", { ...BODY, description: "Cũ" });
  saveDraft("u1", { values: { description: "Một bản nháp khác" }, location });
  const { onOutcome } = renderForm({ editing: item });

  const box = screen.getByLabelText("Mô tả");
  expect(box).toHaveValue("Cũ");
  const user = userEvent.setup();
  await user.clear(box);
  await user.type(box, "Mới");
  await user.click(screen.getByRole("button", { name: "Gửi yêu cầu" }));

  await vi.waitFor(() => expect(onOutcome).toHaveBeenCalled());
  const items = readOutbox("u1");
  expect(items).toHaveLength(1);
  expect(items[0].clientRequestId).toBe(item.clientRequestId);
  expect(items[0].body.description).toBe("Mới");
  // Editing a queued request leaves the draft alone.
  expect(readDraft("u1")?.values.description).toBe("Một bản nháp khác");
});

test("editing an item that was sent meanwhile is refused", async () => {
  onLine = false;
  const item = addToOutbox("u1", BODY);
  const { onOutcome } = renderForm({ editing: item });
  removeFromOutbox("u1", item.clientRequestId); // the runner sent it

  await userEvent.setup().click(screen.getByRole("button", { name: "Gửi yêu cầu" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("không sửa được nữa");
  expect(onOutcome).not.toHaveBeenCalled();
  expect(readOutbox("u1")).toEqual([]);
});

test("the draft key is per account", () => {
  saveDraft("u2", { values: { description: "Của người khác" }, location });
  renderForm();
  expect(screen.getByLabelText("Mô tả")).toHaveValue("");
  expect(window.localStorage.getItem(STORAGE_KEYS.draft("u2"))).not.toBeNull();
});
