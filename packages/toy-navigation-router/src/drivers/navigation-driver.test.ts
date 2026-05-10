import { afterEach, describe, expect, it, vi } from "vitest";
import { createNavigationDriver, shouldIntercept } from "./navigation-driver";
import { NavigationBlockedError } from "../core/errors";
import type {
  ToyNavigateEvent,
  ToyNavigation,
  ToyNavigationEventMap,
} from "../core/navigation-api";
import type { Router } from "../core/router";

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

describe("navigation driver", () => {
  it("intercepts same-origin URL", () => {
    const router = createRouterMock({ canMatch: true });
    const event = createNavigateEvent("/settings");

    expect(shouldIntercept(event, router)).toBe(true);
  });

  it("does not intercept cross-origin URL", () => {
    const router = createRouterMock({ canMatch: true });
    const event = createNavigateEvent("https://example.com/settings");

    expect(shouldIntercept(event, router)).toBe(false);
  });

  it("does not intercept download requests", () => {
    const router = createRouterMock({ canMatch: true });
    const event = createNavigateEvent("/settings", { downloadRequest: "file" });

    expect(shouldIntercept(event, router)).toBe(false);
  });

  it("does not intercept when canIntercept is false", () => {
    const router = createRouterMock({ canMatch: true });
    const event = createNavigateEvent("/settings", { canIntercept: false });

    expect(shouldIntercept(event, router)).toBe(false);
  });

  it("does not intercept unmatched routes", () => {
    const router = createRouterMock({ canMatch: false });
    const event = createNavigateEvent("/unknown");

    expect(shouldIntercept(event, router)).toBe(false);
  });

  it("does not call intercept for non-cancelable events", () => {
    const router = createRouterMock({ canMatch: true });
    let listener: ((event: ToyNavigateEvent) => void) | null = null;
    const navigation = installNavigation((type, nextListener) => {
      if (type === "navigate") {
        listener = nextListener as (event: ToyNavigateEvent) => void;
      }
    });
    const driver = createNavigationDriver(router);
    const event = createNavigateEvent("/settings", { cancelable: false });

    driver.start();
    emitNavigate(listener, event);

    expect(navigation.addEventListener).toHaveBeenCalledWith("navigate", expect.any(Function));
    expect(event.intercept).not.toHaveBeenCalled();
  });

  it("wires blocked, redirect, and commit handlers through precommit", async () => {
    installWindow("/");

    const transition = {
      from: createLocation("/"),
      to: createLocation("/settings"),
      type: "push" as const,
      matches: [],
    };
    const prepareNavigation = vi.fn().mockResolvedValue({
      type: "allow",
      transition,
    });
    const commitPreparedNavigation = vi.fn();
    const router = createRouterMock({
      canMatch: true,
      commitPreparedNavigation,
      prepareNavigation,
    });
    let listener: ((event: ToyNavigateEvent) => void) | null = null;

    installNavigation((type, nextListener) => {
      if (type === "navigate") {
        listener = nextListener as (event: ToyNavigateEvent) => void;
      }
    });

    const driver = createNavigationDriver(router);
    const event = createNavigateEvent("/settings");
    const controller = {
      redirect: vi.fn(),
      addHandler: vi.fn(),
    };

    driver.start();
    emitNavigate(listener, event);

    const options = vi.mocked(event.intercept).mock.calls[0]?.[0];
    await options?.precommitHandler?.(controller);
    await controller.addHandler.mock.calls[0]?.[0]();

    expect(prepareNavigation).toHaveBeenCalledWith({
      event,
      controller,
    });
    expect(commitPreparedNavigation).toHaveBeenCalledWith(transition, event.signal);
  });

  it("prevents default navigateerror handling for blocked navigations", () => {
    const router = createRouterMock({ canMatch: true });
    const listeners = createNavigationListeners();

    installNavigation((type, listener) => {
      if (type === "navigate") {
        listeners.navigate = listener as (event: ToyNavigateEvent) => void;
        return;
      }

      listeners.navigateerror = listener as (event: ErrorEvent) => void;
    });

    const driver = createNavigationDriver(router);
    const preventDefault = vi.fn();
    const event = createNavigateErrorEvent(
      new NavigationBlockedError("dirty form"),
      preventDefault,
    );

    driver.start();
    emitNavigateError(listeners.navigateerror, event);

    expect(preventDefault).toHaveBeenCalledTimes(1);
  });

  it("does not prevent default navigateerror handling for unexpected errors", () => {
    const router = createRouterMock({ canMatch: true });
    const listeners = createNavigationListeners();

    installNavigation((type, listener) => {
      if (type === "navigate") {
        listeners.navigate = listener as (event: ToyNavigateEvent) => void;
        return;
      }

      listeners.navigateerror = listener as (event: ErrorEvent) => void;
    });

    const driver = createNavigationDriver(router);
    const preventDefault = vi.fn();
    const event = createNavigateErrorEvent(new Error("loader failed"), preventDefault);

    driver.start();
    emitNavigateError(listeners.navigateerror, event);

    expect(preventDefault).not.toHaveBeenCalled();
  });

  it("intercepts unknown URLs when a splat route can match", () => {
    const router = createRouterMock({ canMatch: true });
    const event = createNavigateEvent("/unknown");

    expect(shouldIntercept(event, router)).toBe(true);
  });
});

function installNavigation(
  onListener: <TType extends keyof ToyNavigationEventMap>(
    type: TType,
    listener: (event: ToyNavigationEventMap[TType]) => void,
  ) => void,
): ToyNavigation & { addEventListener: ReturnType<typeof vi.fn> } {
  const navigation = {
    addEventListener: vi.fn((_type, listener) => {
      onListener(_type, listener);
    }),
    removeEventListener: vi.fn(),
    navigate: vi.fn(),
  } satisfies ToyNavigation & { addEventListener: ReturnType<typeof vi.fn> };

  (globalThis as { navigation?: ToyNavigation }).navigation = navigation;

  return navigation;
}

function emitNavigate(
  listener: ((event: ToyNavigateEvent) => void) | null,
  event: ToyNavigateEvent,
): void {
  if (!listener) {
    throw new Error("navigate listener was not registered");
  }

  listener(event);
}

function emitNavigateError(
  listener: ((event: ErrorEvent) => void) | null,
  event: ErrorEvent,
): void {
  if (!listener) {
    throw new Error("navigateerror listener was not registered");
  }

  listener(event);
}

function createRouterMock(options: {
  canMatch: boolean;
  commitPreparedNavigation?: Router["commitPreparedNavigation"];
  prepareNavigation?: Router["prepareNavigation"];
}): Router {
  return {
    start: vi.fn(),
    stop: vi.fn(),
    subscribe: vi.fn(),
    getSnapshot: vi.fn(),
    navigate: vi.fn(),
    canMatch: vi.fn(() => options.canMatch),
    match: vi.fn(),
    registerBeforeNavigateHook: vi.fn(),
    prepareNavigation: options.prepareNavigation ?? vi.fn().mockResolvedValue({ type: "blocked" }),
    commitPreparedNavigation: options.commitPreparedNavigation ?? vi.fn(),
    getLoadedComponent: vi.fn(),
  } as unknown as Router;
}

function createNavigateEvent(
  url: string,
  options: {
    canIntercept?: boolean;
    cancelable?: boolean;
    downloadRequest?: string | null;
  } = {},
): ToyNavigateEvent {
  installWindow("/");

  return {
    cancelable: options.cancelable ?? true,
    canIntercept: options.canIntercept ?? true,
    destination: {
      url: new URL(url, getWindow().location.href).href,
    },
    downloadRequest: options.downloadRequest ?? null,
    navigationType: "push" as const,
    signal: new AbortController().signal,
    intercept: vi.fn(),
  } as unknown as ToyNavigateEvent;
}

function createLocation(pathname: string) {
  return {
    href: new URL(pathname, getWindow().location.href).href,
    pathname,
    search: "",
    hash: "",
    state: null,
    key: "",
  };
}

function createNavigateErrorEvent(
  error: unknown,
  preventDefault: ReturnType<typeof vi.fn>,
): ErrorEvent {
  return {
    error,
    preventDefault,
  } as unknown as ErrorEvent;
}

function createNavigationListeners(): {
  navigate: ((event: ToyNavigateEvent) => void) | null;
  navigateerror: ((event: ErrorEvent) => void) | null;
} {
  return {
    navigate: null,
    navigateerror: null,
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
