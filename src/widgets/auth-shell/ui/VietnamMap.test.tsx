import { render, screen } from "@testing-library/react";
import { beforeAll, expect, test } from "vitest";
import type { DisasterEvent } from "@/entities/event";
import { i18n } from "@/shared/i18n";
import { VietnamMap } from "./VietnamMap";

beforeAll(async () => {
  await i18n.changeLanguage("vi");
});

const event = (id: string, alertLevel: DisasterEvent["alertLevel"]): DisasterEvent =>
  ({ id, alertLevel, location: { type: "Point", coordinates: [108, 14] } }) as DisasterEvent;

test("names both archipelagos as Viet Nam's, and says so to screen readers", () => {
  render(<VietnamMap events={[]} />);
  expect(
    screen.getByRole("img", { name: /quần đảo Hoàng Sa và quần đảo Trường Sa/ }),
  ).toBeInTheDocument();
  expect(screen.getByText("Quần đảo Hoàng Sa")).toBeInTheDocument();
  expect(screen.getByText("Quần đảo Trường Sa")).toBeInTheDocument();
  expect(screen.getAllByText("(Việt Nam)")).toHaveLength(2);
  expect(screen.getByText("Biển Đông")).toBeInTheDocument();
});

test("draws one dot per event with a known level", () => {
  const { container } = render(
    <VietnamMap events={[event("a", "red"), event("b", "green"), event("c", "unknown")]} />,
  );
  expect(container.querySelectorAll("svg g")).toHaveLength(2);
});
