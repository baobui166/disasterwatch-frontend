import { RouterProvider } from "react-router";
import { AppProviders } from "./AppProviders";
import { OutboxRunner } from "./OutboxRunner";
import { router } from "./router/router";

export default function App() {
  return (
    <div data-testid="app-root">
      <AppProviders>
        <RouterProvider router={router} />
        <OutboxRunner />
      </AppProviders>
    </div>
  );
}
