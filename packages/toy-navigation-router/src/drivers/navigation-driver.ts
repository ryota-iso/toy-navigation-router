import { NavigationBlockedError } from "../core/errors";
import { getNavigation } from "../core/navigation-api";
import type { ToyNavigateEvent, ToyNavigation } from "../core/navigation-api";
import type { Router } from "../core/router";

export type NavigationDriver = {
  kind: "navigation";
  start(): void;
  stop(): void;
};

export function createNavigationDriver(router: Router): NavigationDriver {
  let navigation: ToyNavigation | null = null;

  function start(): void {
    navigation = getNavigation();
    navigation.addEventListener("navigate", onNavigate);
    navigation.addEventListener("navigateerror", onNavigateError);
  }

  function stop(): void {
    navigation?.removeEventListener("navigate", onNavigate);
    navigation?.removeEventListener("navigateerror", onNavigateError);
    navigation = null;
  }

  function onNavigate(event: ToyNavigateEvent): void {
    if (!shouldIntercept(event, router)) {
      return;
    }

    if (!event.cancelable) {
      return;
    }

    event.intercept({
      focusReset: "after-transition",
      scroll: "after-transition",

      async precommitHandler(controller) {
        const result = await router.prepareNavigation({
          event,
          controller,
        });

        if (result.type === "blocked") {
          throw new NavigationBlockedError(result.reason);
        }

        if (result.type === "redirect") {
          controller.redirect(result.to, {
            history: result.replace ? "replace" : "push",
            ...(result.state !== undefined ? { state: result.state } : {}),
          });
          return;
        }

        controller.addHandler(async () => {
          await router.commitPreparedNavigation(result.transition, event.signal);
        });
      },
    });
  }

  function onNavigateError(event: ErrorEvent): void {
    if (event.error instanceof NavigationBlockedError) {
      event.preventDefault();
    }
  }

  return {
    kind: "navigation",
    start,
    stop,
  };
}

export function shouldIntercept(event: ToyNavigateEvent, router: Router): boolean {
  if (!event.canIntercept) {
    return false;
  }

  if (event.downloadRequest) {
    return false;
  }

  const destination = new URL(event.destination.url, window.location.href);

  if (destination.origin !== window.location.origin) {
    return false;
  }

  return router.canMatch(destination.pathname);
}
