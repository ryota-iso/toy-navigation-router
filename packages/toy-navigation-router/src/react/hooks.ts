import { useContext, useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import type {
  BeforeNavigateHandler,
  NavigateOptions,
  NavigationOutcome,
  RouteMatch,
  RouterLocation,
  RouterSnapshot,
} from "../core/types";
import type { Router } from "../core/router";
import { RouterProviderMissingError } from "../core/errors";
import { RouterContext } from "./context";

export function useRouter(): Router {
  const router = useContext(RouterContext);

  if (!router) {
    throw new RouterProviderMissingError();
  }

  return router;
}

export function useRouterState(): RouterSnapshot {
  const router = useRouter();

  return useSyncExternalStore(
    (listener) => router.subscribe(listener),
    () => router.getSnapshot(),
    () => router.getSnapshot(),
  );
}

export function useLocation(): RouterLocation {
  return useRouterState().location;
}

export function useMatches(): RouteMatch[] {
  return useRouterState().matches;
}

export function useParams<
  TParams extends Record<string, string> = Record<string, string>,
>(): TParams {
  const matches = useRouterState().matches;
  const params = mergeParams(matches);

  return params as TParams;
}

export function mergeParams(matches: RouteMatch[]): Record<string, string> {
  return Object.assign({}, ...matches.map((match) => match.params)) as Record<string, string>;
}

export function useNavigate(): (
  to: string | URL,
  options?: NavigateOptions,
) => Promise<NavigationOutcome> {
  const router = useRouter();

  return (to, options) => router.navigate(to, options);
}

export function useBeforeNavigate(enabled: boolean, handler: BeforeNavigateHandler): void {
  const router = useRouter();
  const handlerRef = useRef(handler);

  useLayoutEffect(() => {
    handlerRef.current = handler;
  });

  useEffect(() => {
    if (!enabled) {
      return;
    }

    return router.registerBeforeNavigateHook((context) => {
      return handlerRef.current(context);
    });
  }, [router, enabled]);
}
