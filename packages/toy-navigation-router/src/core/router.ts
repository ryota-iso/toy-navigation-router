import type { ComponentType } from "react";
import { ComponentCache } from "./component-cache";
import { CrossOriginRedirectError, NavigationBlockedError, RouteNotFoundError } from "./errors";
import { matchRoutes } from "./matcher";
import { getNavigation } from "./navigation-api";
import type {
  ToyNavigateEvent,
  ToyNavigationDestination,
  ToyNavigationPrecommitController,
} from "./navigation-api";
import { normalizeRoutes } from "./route-normalizer";
import { RouterStore } from "./store";
import type {
  BeforeNavigateHandler,
  BeforeNavigateResult,
  CreateRouterOptions,
  NavigateOptions,
  NavigationOutcome,
  NavigationType,
  RouteMatch,
  RouteRecord,
  RouterLocation,
  RouterSnapshot,
} from "./types";
import { createNavigationDriver } from "../drivers/navigation-driver";
import type { NavigationDriver } from "../drivers/navigation-driver";

export type Listener = () => void;

export type PreparedTransition = {
  from: RouterSnapshot["location"];
  to: RouterSnapshot["location"];
  type: NonNullable<RouterSnapshot["navigation"]>["type"];
  matches: RouteMatch[];
};

export type PrepareNavigationInput = {
  event: ToyNavigateEvent;
  controller: ToyNavigationPrecommitController;
};

export type PrepareNavigationResult =
  | {
      type: "allow";
      transition: PreparedTransition;
    }
  | {
      type: "blocked";
      reason?: string;
    }
  | {
      type: "redirect";
      to: string;
      replace?: boolean;
      state?: unknown;
    };

export type Router = {
  start(): void;
  stop(): void;

  subscribe(listener: Listener): () => void;
  getSnapshot(): RouterSnapshot;

  navigate(to: string | URL, options?: NavigateOptions): Promise<NavigationOutcome>;

  canMatch(pathname: string): boolean;
  match(pathname: string): RouteMatch[];

  registerBeforeNavigateHook(handler: BeforeNavigateHandler): () => void;

  prepareNavigation(input: PrepareNavigationInput): Promise<PrepareNavigationResult>;

  commitPreparedNavigation(transition: PreparedTransition, signal: AbortSignal): Promise<void>;

  getLoadedComponent(routeId: string): ComponentType<unknown> | null;
};

type NavigationDecision =
  | { type: "allow" }
  | { type: "blocked"; reason?: string }
  | { type: "redirect"; to: string; replace?: boolean; state?: unknown };

const INITIAL_LOCATION: RouterLocation = {
  href: "",
  pathname: "/",
  search: "",
  hash: "",
  state: null,
  key: "",
};

const INITIAL_SNAPSHOT: RouterSnapshot = {
  status: "initial",
  location: INITIAL_LOCATION,
  matches: [],
  error: null,
  navigation: null,
  blocker: null,
};

export class RouterImpl implements Router {
  private started = false;
  private routes: RouteRecord[];
  private store: RouterStore<RouterSnapshot>;
  private componentCache = new ComponentCache();
  private beforeNavigateHooks = new Set<BeforeNavigateHandler>();
  private driver: NavigationDriver;
  private initializationGeneration = 0;

  constructor(options: CreateRouterOptions) {
    this.routes = normalizeRoutes(options.routes);
    this.store = new RouterStore(INITIAL_SNAPSHOT);
    this.driver = createNavigationDriver(this);
  }

  start(): void {
    if (this.started) {
      return;
    }

    this.driver.start();
    this.started = true;

    this.initializationGeneration += 1;
    void this.initializeFromCurrentLocation(this.initializationGeneration);
  }

  stop(): void {
    if (!this.started) {
      return;
    }

    this.driver.stop();
    this.started = false;
    this.initializationGeneration += 1;
  }

  subscribe = (listener: Listener): (() => void) => {
    return this.store.subscribe(listener);
  };

  getSnapshot = (): RouterSnapshot => {
    return this.store.getSnapshot();
  };

  async navigate(to: string | URL, options: NavigateOptions = {}): Promise<NavigationOutcome> {
    try {
      const navigation = getNavigation();
      const result = navigation.navigate(String(to), {
        history: options.replace ? "replace" : "push",
        ...(options.state !== undefined ? { state: options.state } : {}),
        ...(options.info !== undefined ? { info: options.info } : {}),
      });

      await Promise.all([result.committed, result.finished]);

      return { type: "success" };
    } catch (error) {
      if (error instanceof NavigationBlockedError) {
        return {
          type: "blocked",
          ...(error.reason !== undefined ? { reason: error.reason } : {}),
        };
      }

      return {
        type: "error",
        error,
      };
    }
  }

  canMatch(pathname: string): boolean {
    return matchRoutes(this.routes, pathname) !== null;
  }

  match(pathname: string): RouteMatch[] {
    const matches = matchRoutes(this.routes, pathname);

    if (!matches) {
      throw new RouteNotFoundError(pathname);
    }

    return matches;
  }

  registerBeforeNavigateHook(handler: BeforeNavigateHandler): () => void {
    this.beforeNavigateHooks.add(handler);

    return () => {
      this.beforeNavigateHooks.delete(handler);
    };
  }

  async prepareNavigation({ event }: PrepareNavigationInput): Promise<PrepareNavigationResult> {
    const snapshot = this.store.getSnapshot();
    const from = snapshot.location;
    const to = createLocationFromDestination(event.destination);
    const type = event.navigationType;

    this.store.setSnapshot({
      ...snapshot,
      status: "checking",
      error: null,
      navigation: { from, to, type },
      blocker: null,
    });

    try {
      const decision = await this.runBeforeNavigateHooks({
        from,
        to,
        type,
        signal: event.signal,
      });

      if (decision.type === "blocked") {
        this.store.setSnapshot({
          ...this.store.getSnapshot(),
          status: "blocked",
          navigation: null,
          blocker: {
            id: "before-navigate",
            from,
            to,
            ...(decision.reason !== undefined ? { reason: decision.reason } : {}),
          },
        });

        return {
          type: "blocked",
          ...(decision.reason !== undefined ? { reason: decision.reason } : {}),
        };
      }

      if (decision.type === "redirect") {
        this.store.setSnapshot({
          ...this.store.getSnapshot(),
          status: "idle",
          navigation: null,
          blocker: null,
        });

        return {
          type: "redirect",
          to: decision.to,
          ...(decision.replace !== undefined ? { replace: decision.replace } : {}),
          ...(decision.state !== undefined ? { state: decision.state } : {}),
        };
      }

      const matches = matchRoutes(this.routes, to.pathname);

      if (!matches) {
        throw new RouteNotFoundError(to.pathname);
      }

      this.store.setSnapshot({
        ...this.store.getSnapshot(),
        status: "loading",
        navigation: { from, to, type },
        blocker: null,
      });

      await this.loadMatches(matches);

      if (event.signal.aborted) {
        return { type: "blocked" };
      }

      return {
        type: "allow",
        transition: {
          from,
          to,
          type,
          matches,
        },
      };
    } catch (error) {
      this.store.setSnapshot({
        ...this.store.getSnapshot(),
        status: "error",
        error,
        navigation: null,
        blocker: null,
      });

      throw error;
    }
  }

  async commitPreparedNavigation(
    transition: PreparedTransition,
    signal: AbortSignal,
  ): Promise<void> {
    if (signal.aborted) {
      return;
    }

    this.store.setSnapshot({
      status: "idle",
      location: transition.to,
      matches: transition.matches,
      error: null,
      navigation: null,
      blocker: null,
    });
  }

  getLoadedComponent(routeId: string): ComponentType<unknown> | null {
    return this.componentCache.get(routeId);
  }

  private async initializeFromCurrentLocation(generation: number): Promise<void> {
    const navigation = getNavigation();
    const location = createLocationFromUrl(window.location.href, navigation.currentEntry);

    try {
      const matches = this.match(location.pathname);

      await this.loadMatches(matches);

      if (!this.canCommitInitialSnapshot(generation)) {
        return;
      }

      this.store.setSnapshot({
        status: "idle",
        location,
        matches,
        error: null,
        navigation: null,
        blocker: null,
      });
    } catch (error) {
      if (!this.canCommitInitialSnapshot(generation)) {
        return;
      }

      this.store.setSnapshot({
        ...this.store.getSnapshot(),
        status: "error",
        location,
        error,
        navigation: null,
        blocker: null,
      });
    }
  }

  private canCommitInitialSnapshot(generation: number): boolean {
    return (
      this.started &&
      this.initializationGeneration === generation &&
      this.store.getSnapshot().status === "initial"
    );
  }

  private async runBeforeNavigateHooks(context: {
    from: RouterLocation;
    to: RouterLocation;
    type: NavigationType;
    signal: AbortSignal;
  }): Promise<NavigationDecision> {
    for (const hook of this.beforeNavigateHooks) {
      const decision = normalizeBeforeNavigateResult(await hook(context));

      if (decision.type === "redirect" && !isSameOriginUrl(decision.to)) {
        throw new CrossOriginRedirectError(decision.to);
      }

      if (decision.type !== "allow") {
        return decision;
      }
    }

    return { type: "allow" };
  }

  private async loadMatches(matches: RouteMatch[]): Promise<void> {
    await Promise.all(
      matches.map((match) => {
        return this.componentCache.load(match.route);
      }),
    );
  }
}

function normalizeBeforeNavigateResult(result: BeforeNavigateResult): NavigationDecision {
  if (result === undefined || result === true) {
    return { type: "allow" };
  }

  if (result === false) {
    return { type: "blocked" };
  }

  if (result.type === "block") {
    return {
      type: "blocked",
      ...(result.reason !== undefined ? { reason: result.reason } : {}),
    };
  }

  if (result.type === "redirect") {
    return {
      type: "redirect",
      to: result.to,
      ...(result.replace !== undefined ? { replace: result.replace } : {}),
      ...(result.state !== undefined ? { state: result.state } : {}),
    };
  }

  return { type: "allow" };
}

function createLocationFromDestination(destination: ToyNavigationDestination): RouterLocation {
  return createLocationFromUrl(destination.url, destination);
}

function createLocationFromUrl(
  href: string,
  entry:
    | {
        key?: string;
        getState?: () => unknown;
      }
    | undefined,
): RouterLocation {
  const url = new URL(href, window.location.href);

  return {
    href: url.href,
    pathname: url.pathname,
    search: url.search,
    hash: url.hash,
    state: entry?.getState?.() ?? null,
    key: entry?.key ?? "",
  };
}

function isSameOriginUrl(href: string): boolean {
  const url = new URL(href, window.location.href);

  return url.origin === window.location.origin;
}
