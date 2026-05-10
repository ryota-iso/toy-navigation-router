import { describe, expect, it, vi, afterEach } from "vitest";
import { createRouter } from "./create-router";
import type { ToyNavigateEvent, ToyNavigation } from "./navigation-api";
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

  it("throws on start when Navigation API is not available", () => {
    Reflect.deleteProperty(globalThis, "navigation");

    const router = createRouter({ routes: [{ path: "/" }] });

    expect(() => router.start()).toThrow(
      "Navigation API is required. toy-navigate-router does not support History API fallback.",
    );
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
});

function lazyComponent() {
  return Promise.resolve({
    default: function TestComponent() {
      return null;
    },
  });
}

function installNavigation(): ToyNavigation & {
  navigate: ReturnType<typeof vi.fn>;
} {
  const navigation = {
    currentEntry: {
      key: "current",
      getState: () => null,
    },
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    navigate: vi.fn(() => ({
      committed: Promise.resolve(),
      finished: Promise.resolve(),
    })),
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
