import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { expect, test } from "vitest";
import { Select } from "./select";

function Filter() {
  const [value, setValue] = useState<"rain" | "wind" | null>(null);
  return (
    <Select
      label="Loại"
      value={value}
      options={[
        ["rain", "Mưa"],
        ["wind", "Gió"],
      ]}
      onChange={setValue}
      all="Tất cả"
    />
  );
}

test("a filter reads its label until a value is chosen, and all clears it", async () => {
  render(<Filter />);
  const user = userEvent.setup();
  const chip = screen.getByRole("combobox", { name: "Loại" });
  expect(chip).toHaveTextContent("Loại: Tất cả");

  await user.click(chip);
  await user.click(await screen.findByRole("option", { name: "Gió" }));
  expect(chip).toHaveTextContent("Gió");

  await user.click(chip);
  await user.click(await screen.findByRole("option", { name: "Tất cả" }));
  expect(chip).toHaveTextContent("Loại: Tất cả");
});
