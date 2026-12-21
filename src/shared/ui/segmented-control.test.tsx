import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { expect, test } from "vitest";
import { SegmentedControl } from "./segmented-control";

function Range() {
  const [value, setValue] = useState<"24h" | "7d">("7d");
  return (
    <SegmentedControl
      label="Khoảng thời gian"
      value={value}
      options={[
        ["24h", "24 giờ"],
        ["7d", "7 ngày"],
      ]}
      onChange={setValue}
    />
  );
}

test("a radio group named by its label, one option checked", async () => {
  render(<Range />);
  const group = screen.getByRole("group", { name: "Khoảng thời gian" });
  expect(group).toBeInTheDocument();
  expect(screen.getByRole("radio", { name: "7 ngày" })).toBeChecked();

  await userEvent.click(screen.getByRole("radio", { name: "24 giờ" }));

  expect(screen.getByRole("radio", { name: "24 giờ" })).toBeChecked();
  expect(screen.getByRole("radio", { name: "7 ngày" })).not.toBeChecked();
});

test("two controls on one page keep their choices apart", async () => {
  render(
    <>
      <Range />
      <Range />
    </>,
  );
  const [first, second] = screen.getAllByRole("radio", { name: "24 giờ" });

  await userEvent.click(first!);

  expect(first).toBeChecked();
  expect(second).not.toBeChecked();
  expect(screen.getAllByRole("radio", { name: "7 ngày" })[1]).toBeChecked();
});
