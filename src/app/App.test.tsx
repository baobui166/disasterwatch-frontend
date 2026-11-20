import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import App from "./App";

test("the app mounts", () => {
  render(<App />);
  expect(screen.getByTestId("app-root")).toBeInTheDocument();
});
