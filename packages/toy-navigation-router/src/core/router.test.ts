import { describe, expect, it, vi, afterEach } from "vitest";
import { createRouter } from "./create-router";
import {
  CrossOriginRedirectError,
  NavigationApiUnavailableError,
  NavigationBlockedError,
  ToyNavigationRouterError,
} from "./errors";
import type { ToyNavigateEvent, ToyNavigation, ToyNavigationResult } from "./navigation-api";
import { block, redirect } from "./navigation-result";

const originalNavigation = (globalThis as { navigation?: ToyNavigation }).navigation;
const originalWindow = (globalThis as { window?: unknown }).window;

afterEach(() => {
  if (originalNavigation) {
    (globalThis as { navigation?: ToyNavigation }).navigation = originalNavigation;
  } else {
    Reflect.deleteProperty(globalThis, "navigation");
  }

  if (originalWindow) {
    (globalThis as { window?: unknown }).window = originalWindow;
  } else {
    Reflect.deleteProperty(globalThis, "window");
  }
});

describe("RouterImpl", () => {
  it("creates a router", () => {
    const router = createRouter({ routes: [{ path: "/" }] });

    expect(router.canMatch("/")).toBe(true);
  });

  it("initializes from current location on start", async () => {
    installNavigation();
    installWindow("/users/1");

    const router = createRouter({
      routes: [{ path: "/users/:id", component: lazyComponent }],
    });

    router.start();

    await vi.waitFor(() => {
      expect(router.getSnapshot().status).toBe("idle");
    });

    expect(router.getSnapshot().location.pathname).toBe("/users/1");
    expect(router.getSnapshot().matches[0]?.params).toEqual({ id: "1" });
  });

  it("keeps initial status while initial route component is pending", async () => {
    installNavigation();
    installWindow("/users/1");

    const resolveComponent = createDeferredResolver();
    const pendingComponent = new Promise<{ default: () => null }>((resolve) => {
      resolveComponent.current = () => {
        resolve({
          default: function TestComponent() {
            return null;
          },
        });
      };
    });
    const router = createRouter({
      routes: [
        {
          path: "/users/:id",
          component: () => pendingComponent,
        },
      ],
    });

    router.start();
    await Promise.resolve();

    expect(router.getSnapshot().status).toBe("initial");
    expect(router.getSnapshot().location.pathname).toBe("/");
    expect(router.getSnapshot().matches).toEqual([]);

    resolveComponent.current();

    await vi.waitFor(() => {
      expect(router.getSnapshot().status).toBe("idle");
    });
    expect(router.getSnapshot().location.pathname).toBe("/users/1");
    expect(router.getSnapshot().matches[0]?.params).toEqual({ id: "1" });
  });

  it("does not let pending initialization overwrite a committed navigation", async () => {
    installNavigation();
    installWindow("/users/1");

    const resolveInitialComponent = createDeferredResolver();
    const initialComponent = new Promise<{ default: () => null }>((resolve) => {
      resolveInitialComponent.current = () => {
        resolve({
          default: function InitialComponent() {
            return null;
          },
        });
      };
    });
    const router = createRouter({
      routes: [
        {
          path: "/users/:id",
          component: () => initialComponent,
        },
        {
          path: "/next",
          component: lazyComponent,
        },
      ],
    });

    router.start();
    await Promise.resolve();

    const preparation = await router.prepareNavigation({
      event: createNavigateEvent("/next"),
      controller: createPrecommitController(),
    });

    expect(preparation.type).toBe("allow");

    if (preparation.type !== "allow") {
      throw new Error("Navigation preparation was expected to be allowed");
    }

    await router.commitPreparedNavigation(preparation.transition, new AbortController().signal);
    expect(router.getSnapshot().location.pathname).toBe("/next");

    resolveInitialComponent.current();
    await flushPromises();

    expect(router.getSnapshot().status).toBe("idle");
    expect(router.getSnapshot().location.pathname).toBe("/next");
    expect(router.getSnapshot().matches[0]?.route.fullPath).toBe("/next");
  });

  it("does not update snapshot when pending initialization finishes after stop", async () => {
    installNavigation();
    installWindow("/users/1");

    const resolveInitialComponent = createDeferredResolver();
    const initialComponent = new Promise<{ default: () => null }>((resolve) => {
      resolveInitialComponent.current = () => {
        resolve({
          default: function InitialComponent() {
            return null;
          },
        });
      };
    });
    const router = createRouter({
      routes: [
        {
          path: "/users/:id",
          component: () => initialComponent,
        },
      ],
    });

    router.start();
    await Promise.resolve();
    router.stop();

    resolveInitialComponent.current();
    await flushPromises();

    expect(router.getSnapshot().status).toBe("initial");
    expect(router.getSnapshot().location.pathname).toBe("/");
    expect(router.getSnapshot().matches).toEqual([]);
  });

  it("throws on start when Navigation API is not available", () => {
    Reflect.deleteProperty(globalThis, "navigation");

    const router = createRouter({ routes: [{ path: "/" }] });

    expect(() => router.start()).toThrow(NavigationApiUnavailableError);

    try {
      router.start();
    } catch (error) {
      expect(error).toBeInstanceOf(ToyNavigationRouterError);
      expect(error).toHaveProperty(
        "message",
        "Navigation API is required. toy-navigation-router does not support History API fallback.",
      );
    }
  });

  it("returns route match availability", () => {
    const router = createRouter({ routes: [{ path: "/settings" }] });

    expect(router.canMatch("/settings")).toBe(true);
    expect(router.canMatch("/unknown")).toBe(false);
  });

  it("registers and unregisters before navigate hooks", async () => {
    const router = createRouter({ routes: [{ path: "/next" }] });
    const hook = vi.fn(() => true);
    const unregister = router.registerBeforeNavigateHook(hook);

    await router.prepareNavigation({
      event: createNavigateEvent("/next"),
      controller: createPrecommitController(),
    });

    unregister();
    await router.prepareNavigation({
      event: createNavigateEvent("/next"),
      controller: createPrecommitController(),
    });

    expect(hook).toHaveBeenCalledTimes(1);
  });

  it("blocks when a hook returns false", async () => {
    const router = createRouter({ routes: [{ path: "/next" }] });

    router.registerBeforeNavigateHook(() => false);

    await expect(
      router.prepareNavigation({
        event: createNavigateEvent("/next"),
        controller: createPrecommitController(),
      }),
    ).resolves.toEqual({ type: "blocked" });
    expect(router.getSnapshot().status).toBe("blocked");
  });

  it("blocks when a hook returns block result", async () => {
    const router = createRouter({ routes: [{ path: "/next" }] });

    router.registerBeforeNavigateHook(() => block("dirty form"));

    await expect(
      router.prepareNavigation({
        event: createNavigateEvent("/next"),
        controller: createPrecommitController(),
      }),
    ).resolves.toEqual({ type: "blocked", reason: "dirty form" });
  });

  it("returns redirect result when a hook returns redirect", async () => {
    const router = createRouter({ routes: [{ path: "/next" }] });

    router.registerBeforeNavigateHook(() => redirect("/login"));

    await expect(
      router.prepareNavigation({
        event: createNavigateEvent("/next"),
        controller: createPrecommitController(),
      }),
    ).resolves.toEqual({ type: "redirect", to: "/login" });
  });

  it("returns redirect result for same-origin absolute redirect URLs", async () => {
    const router = createRouter({ routes: [{ path: "/next" }] });

    router.registerBeforeNavigateHook(() => redirect("https://toy.local/login"));

    await expect(
      router.prepareNavigation({
        event: createNavigateEvent("/next"),
        controller: createPrecommitController(),
      }),
    ).resolves.toEqual({ type: "redirect", to: "https://toy.local/login" });
  });

  it("throws when a hook returns a cross-origin redirect", async () => {
    const router = createRouter({ routes: [{ path: "/next" }] });

    router.registerBeforeNavigateHook(() => redirect("https://example.com/login"));

    await expect(
      router.prepareNavigation({
        event: createNavigateEvent("/next"),
        controller: createPrecommitController(),
      }),
    ).rejects.toThrow(CrossOriginRedirectError);
    expect(router.getSnapshot().status).toBe("error");
    expect(router.getSnapshot().error).toBeInstanceOf(CrossOriginRedirectError);
  });

  it("runs hooks sequentially and stops at first block", async () => {
    const router = createRouter({ routes: [{ path: "/next" }] });
    const calls: string[] = [];

    router.registerBeforeNavigateHook(() => {
      calls.push("first");
      return false;
    });
    router.registerBeforeNavigateHook(() => {
      calls.push("second");
      return true;
    });

    await router.prepareNavigation({
      event: createNavigateEvent("/next"),
      controller: createPrecommitController(),
    });

    expect(calls).toEqual(["first"]);
  });

  it("keeps current location and matches while preparing a loading navigation", async () => {
    installWindow("/");

    const resolveInitialComponent = createDeferredResolver();
    const initialComponent = new Promise<{ default: () => null }>((resolve) => {
      resolveInitialComponent.current = () => {
        resolve({
          default: function InitialComponent() {
            return null;
          },
        });
      };
    });
    const resolveNextComponent = createDeferredResolver();
    const nextComponent = new Promise<{ default: () => null }>((resolve) => {
      resolveNextComponent.current = () => {
        resolve({
          default: function NextComponent() {
            return null;
          },
        });
      };
    });
    const router = createRouter({
      routes: [
        { path: "/", component: () => initialComponent },
        { path: "/next", component: () => nextComponent },
      ],
    });

    installNavigation();
    router.start();
    resolveInitialComponent.current();

    await vi.waitFor(() => {
      expect(router.getSnapshot().status).toBe("idle");
    });

    const currentLocation = router.getSnapshot().location;
    const currentMatches = router.getSnapshot().matches;
    const preparation = router.prepareNavigation({
      event: createNavigateEvent("/next"),
      controller: createPrecommitController(),
    });

    await vi.waitFor(() => {
      expect(router.getSnapshot().status).toBe("loading");
    });
    expect(router.getSnapshot().location).toBe(currentLocation);
    expect(router.getSnapshot().matches).toBe(currentMatches);

    resolveNextComponent.current();

    await expect(preparation).resolves.toMatchObject({
      type: "allow",
    });
    expect(router.getSnapshot().location).toBe(currentLocation);
    expect(router.getSnapshot().matches).toBe(currentMatches);
  });

  it("uses Navigation API for programmatic navigation", async () => {
    const navigation = installNavigation();
    const router = createRouter({ routes: [{ path: "/settings" }] });

    await expect(router.navigate("/settings")).resolves.toEqual({
      type: "success",
    });

    expect(navigation.navigate).toHaveBeenCalledWith("/settings", {
      history: "push",
    });
  });

  it("returns blocked when programmatic navigation promises reject with NavigationBlockedError", async () => {
    const error = new NavigationBlockedError("dirty form");
    const navigation = installNavigation({
      committed: Promise.reject(error),
      finished: Promise.reject(error),
    });
    const router = createRouter({ routes: [{ path: "/settings" }] });

    await expect(router.navigate("/settings")).resolves.toEqual({
      type: "blocked",
      reason: "dirty form",
    });

    expect(navigation.navigate).toHaveBeenCalledWith("/settings", {
      history: "push",
    });
  });
});

function lazyComponent() {
  return Promise.resolve({
    default: function TestComponent() {
      return null;
    },
  });
}

function createDeferredResolver(): { current: () => void } {
  return {
    current: () => {
      throw new Error("Deferred resolver was not initialized");
    },
  };
}

function installNavigation(
  result: ToyNavigationResult = {
    committed: Promise.resolve(),
    finished: Promise.resolve(),
  },
): ToyNavigation & {
  navigate: ReturnType<typeof vi.fn>;
} {
  const navigation = {
    currentEntry: {
      key: "current",
      getState: () => null,
    },
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    navigate: vi.fn(() => result),
  } satisfies ToyNavigation & { navigate: ReturnType<typeof vi.fn> };

  (globalThis as { navigation?: ToyNavigation }).navigation = navigation;

  return navigation;
}

function createNavigateEvent(pathname: string): ToyNavigateEvent {
  installWindow("/");

  return {
    cancelable: true,
    canIntercept: true,
    destination: {
      url: new URL(pathname, getWindow().location.href).href,
      key: "next",
      getState: () => null,
    },
    downloadRequest: null,
    navigationType: "push" as const,
    signal: new AbortController().signal,
    intercept: vi.fn(),
  } as unknown as ToyNavigateEvent;
}

function createPrecommitController() {
  return {
    redirect: vi.fn(),
    addHandler: vi.fn(),
  };
}

function installWindow(pathname: string): void {
  (globalThis as { window?: unknown }).window = {
    location: new URL(pathname, "https://toy.local"),
  };
}

function getWindow(): { location: Location | URL } {
  return (globalThis as { window: { location: Location | URL } }).window;
}

async function flushPromises(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
}
