import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, expect, test, vi } from "vitest";
import type { Team } from "@/entities/team";
import { api } from "@/shared/api";
import { i18n } from "@/shared/i18n";
import { TeamForm } from "./TeamForm";

beforeAll(async () => {
  await i18n.changeLanguage("vi");
});

afterEach(() => {
  vi.restoreAllMocks();
});

const BASE = { lat: 16.4637, lng: 107.5909 };

const renderForm = (team?: Team) => {
  const onSaved = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <TeamForm
        team={team}
        defaultBase={BASE}
        renderPlace={({ radiusKm }) => <p>bản đồ {radiusKm} km</p>}
        onSaved={onSaved}
        onCancel={() => {}}
      />
    </QueryClientProvider>,
  );
  return onSaved;
};

test("a new team needs a name and a valid phone", async () => {
  const post = vi.spyOn(api, "post");
  renderForm();
  const user = userEvent.setup();

  await user.type(screen.getByLabelText("SĐT trưởng đội"), "123");
  await user.click(screen.getByRole("button", { name: "Lưu" }));

  expect(await screen.findByText("Nhập tên đội")).toBeInTheDocument();
  expect(screen.getByText(/Số điện thoại gồm 10 số/)).toBeInTheDocument();
  expect(post).not.toHaveBeenCalled();
});

test("adds a team with its base, radius, needs and capacity", async () => {
  const saved = { id: "t1", name: "Đội Vỹ Dạ" };
  const post = vi.spyOn(api, "post").mockResolvedValue({ team: saved });
  const onSaved = renderForm();
  const user = userEvent.setup();

  await user.type(screen.getByLabelText("Tên đội"), "Đội Vỹ Dạ");
  await user.type(screen.getByLabelText("SĐT trưởng đội"), "+84 905 214 377");
  await user.click(screen.getByRole("button", { name: /Y tế/ }));
  await user.click(screen.getByRole("button", { name: "Thêm một" }));

  expect(screen.getByText("bản đồ 5 km")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Lưu" }));

  expect(post).toHaveBeenCalledWith("/admin/teams", {
    name: "Đội Vỹ Dạ",
    leaderPhone: "0905214377",
    categories: ["food", "evacuation"],
    base: BASE,
    radiusKm: 5,
    capacity: 6,
    active: true,
  });
  expect(onSaved).toHaveBeenCalledWith(saved);
});

test("at least one need stays chosen", async () => {
  renderForm();
  const user = userEvent.setup();
  for (const name of [/Lương thực/, /Sơ tán/, /Y tế/]) {
    await user.click(screen.getByRole("button", { name }));
  }
  await user.click(screen.getByRole("button", { name: "Lưu" }));
  expect(await screen.findByText("Chọn ít nhất một loại nhu cầu")).toBeInTheDocument();
});

test("an edit sends only what changed, not back what changed elsewhere", async () => {
  const team: Team = {
    id: "t1",
    name: "Đội Vỹ Dạ",
    leaderPhone: "0905214377",
    base: BASE,
    radiusKm: 5,
    categories: ["food"],
    capacity: 5,
    active: true,
    openCount: 0,
  };
  const patch = vi.spyOn(api, "patch").mockResolvedValue({ team: { ...team, capacity: 6 } });
  renderForm(team);
  const user = userEvent.setup();

  await user.click(screen.getByRole("button", { name: "Thêm một" }));
  await user.click(screen.getByRole("button", { name: "Lưu" }));

  expect(patch).toHaveBeenCalledWith("/admin/teams/t1", { capacity: 6 });
});
