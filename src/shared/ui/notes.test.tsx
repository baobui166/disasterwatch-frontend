import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, expect, test, vi } from "vitest";
import { i18n } from "@/shared/i18n";
import { EmptyNote, ErrorNote } from "./notes";

beforeAll(async () => {
  await i18n.changeLanguage("vi");
});

test("an error note is an alert, with no button unless it can retry", () => {
  render(<ErrorNote>Không lưu được</ErrorNote>);
  expect(screen.getByRole("alert")).toHaveTextContent("Không lưu được");
  expect(screen.queryByRole("button")).toBeNull();
});

test("an error note that can retry calls back from its button", async () => {
  const retry = vi.fn();
  render(<ErrorNote onRetry={retry}>Không tải được</ErrorNote>);

  await userEvent.click(screen.getByRole("button", { name: "Thử lại" }));

  expect(retry).toHaveBeenCalledTimes(1);
});

test("an empty note shows its text", () => {
  render(<EmptyNote>Chưa có đội nào</EmptyNote>);
  expect(screen.getByText("Chưa có đội nào")).toBeInTheDocument();
});
