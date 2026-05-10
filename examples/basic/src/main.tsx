import { createRoot } from "react-dom/client";
import { RouterProvider } from "toy-navigation-router/react";
import { router } from "./router";
import "./styles.css";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Root element not found.");
}

createRoot(rootElement).render(
  <RouterProvider
    router={router}
    fallback={<div className="screen-message">Loading...</div>}
    errorFallback={(error) => (
      <div className="screen-message" role="alert">
        {error instanceof Error ? error.message : "Unknown router error"}
      </div>
    )}
  />,
);
