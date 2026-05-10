import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Router } from "../core/router";
import type { RouterSnapshot } from "../core/types";
import { RouterContext } from "./context";
import { RouteRenderer } from "./route-renderer";

describe("RouteRenderer", () => {
  it("renders fallback for initial status", () => {
    const router = createRouterMock({
      status: "initial",
      matches: [],
    });

    const html = renderToStaticMarkup(
      <RouterContext.Provider value={router}>
        <RouteRenderer fallback={<div>Loading</div>} />
      </RouterContext.Provider>,
    );

    expect(html).toContain("Loading");
  });

  it("keeps rendering route tree while loading after initial render", () => {
    const routeId = "home";
    const router = createRouterMock({
      status: "loading",
      matches: [
        {
          route: {
            id: routeId,
            path: "/",
            fullPath: "/",
            index: false,
            parent: null,
            children: [],
            score: 1,
            order: 0,
          },
          params: {},
          pathname: "/",
        },
      ],
    });

    const html = renderToStaticMarkup(
      <RouterContext.Provider value={router}>
        <RouteRenderer fallback={<div>Loading</div>} />
      </RouterContext.Provider>,
    );

    expect(html).toContain("Current page");
    expect(html).not.toContain("Loading");
  });

  it("renders error fallback for error status", () => {
    const router = createRouterMock({
      status: "error",
      error: new Error("Route failed"),
      matches: [],
    });

    const html = renderToStaticMarkup(
      <RouterContext.Provider value={router}>
        <RouteRenderer
          fallback={<div>Loading</div>}
          errorFallback={(error) => (
            <div>{error instanceof Error ? error.message : "Unknown error"}</div>
          )}
        />
      </RouterContext.Provider>,
    );

    expect(html).toContain("Route failed");
  });
});

function createRouterMock(overrides: Partial<RouterSnapshot>): Router {
  const snapshot: RouterSnapshot = {
    status: "idle",
    location: {
      href: "https://toy.local/",
      pathname: "/",
      search: "",
      hash: "",
      state: null,
      key: "",
    },
    matches: [],
    error: null,
    navigation: null,
    blocker: null,
    ...overrides,
  };

  return {
    start: () => undefined,
    stop: () => undefined,
    subscribe: () => {
      return () => undefined;
    },
    getSnapshot: () => snapshot,
    navigate: async () => ({ type: "success" }),
    canMatch: () => true,
    match: () => [],
    registerBeforeNavigateHook: () => {
      return () => undefined;
    },
    prepareNavigation: async () => ({ type: "blocked" }),
    commitPreparedNavigation: async () => undefined,
    getLoadedComponent: () => CurrentPage,
  };
}

function CurrentPage() {
  return <div>Current page</div>;
}
