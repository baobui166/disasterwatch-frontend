import { act, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { afterEach, expect, test } from "vitest";
import { clearUserId, setUserId } from "@/shared/session";
import { RequireAuth } from "./RequireAuth";

afterEach(() => {
  clearUserId();
});

function Where() {
  const location = useLocation();
  return <p data-testid="where">{location.pathname + location.search}</p>;
}

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<RequireAuth />}>
          <Route path="/me" element={<p>private page</p>} />
        </Route>
        <Route path="/login" element={<Where />} />
      </Routes>
    </MemoryRouter>,
  );

test("a guest is sent to sign in, keeping where they were going", () => {
  renderAt("/me?tab=1");
  expect(screen.getByTestId("where")).toHaveTextContent("/login?returnTo=%2Fme%3Ftab%3D1");
});

test("a signed-in person sees the page", () => {
  setUserId("u1");
  renderAt("/me");
  expect(screen.getByText("private page")).toBeInTheDocument();
});

test("when the session ends on the page, they are sent to sign in", () => {
  setUserId("u1");
  renderAt("/me");
  act(() => clearUserId());
  expect(screen.getByTestId("where")).toHaveTextContent("/login?returnTo=%2Fme");
});
