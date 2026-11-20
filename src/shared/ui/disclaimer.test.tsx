import { render, screen } from "@testing-library/react";
import { beforeAll, expect, test } from "vitest";
import { i18n } from "@/shared/i18n";
import { Disclaimer } from "./disclaimer";

beforeAll(async () => {
  await i18n.changeLanguage("vi");
});

const telLinks = () =>
  screen
    .getAllByRole("link")
    .map((a) => a.getAttribute("href"))
    .filter((href) => href?.startsWith("tel:"));

test("the compact form keeps the reference note, NCHMF and the three numbers", () => {
  render(<Disclaimer compact />);
  expect(screen.getByText(/chỉ mang tính tham khảo/)).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "nchmf.gov.vn" })).toHaveAttribute(
    "href",
    "https://nchmf.gov.vn",
  );
  expect(telLinks()).toEqual(["tel:113", "tel:114", "tel:115"]);
  expect(screen.queryByText(/không thay thế các số khẩn cấp/)).not.toBeInTheDocument();
});

test("the full form also says the app does not replace emergency numbers", () => {
  render(<Disclaimer />);
  expect(screen.getByText(/không thay thế các số khẩn cấp/)).toBeInTheDocument();
  expect(telLinks()).toEqual(["tel:113", "tel:114", "tel:115"]);
});
