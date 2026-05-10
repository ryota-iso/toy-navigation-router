import type { ComponentType } from 'react';

export type LazyRouteComponent = () => Promise<{
  default: ComponentType<unknown>;
}>;

export type RouteObject = {
  id?: string;
  path?: string;
  index?: boolean;
  component?: LazyRouteComponent;
  children?: RouteObject[];
  errorComponent?: LazyRouteComponent;
  meta?: Record<string, unknown>;
};

export type RouteRecord = {
  id: string;
  path: string;
  fullPath: string;
  index: boolean;
  parent: RouteRecord | null;
  children: RouteRecord[];
  component?: LazyRouteComponent;
  errorComponent?: LazyRouteComponent;
  meta?: Record<string, unknown>;
  score: number;
  order: number;
};

export type RouteMatch = {
  route: RouteRecord;
  params: Record<string, string>;
  pathname: string;
};

export type NavigationType = 'push' | 'replace' | 'reload' | 'traverse';

export type RouterLocation = {
  href: string;
  pathname: string;
  search: string;
  hash: string;
  state: unknown;
  key: string;
};

export type RouterStatus =
  | 'initial'
  | 'idle'
  | 'checking'
  | 'loading'
  | 'blocked'
  | 'error';

export type RouterSnapshot = {
  status: RouterStatus;
  location: RouterLocation;
  matches: RouteMatch[];
  error: unknown | null;
  navigation: null | {
    from: RouterLocation;
    to: RouterLocation;
    type: NavigationType;
  };
  blocker: null | {
    id: string;
    from: RouterLocation;
    to: RouterLocation;
    reason?: string;
  };
};

export type CreateRouterOptions = {
  routes: RouteObject[];
};

export type NavigateOptions = {
  replace?: boolean;
  state?: unknown;
  info?: unknown;
};

export type NavigationOutcome =
  | { type: 'success' }
  | { type: 'blocked'; reason?: string }
  | { type: 'error'; error: unknown };

export type BeforeNavigateContext = {
  from: RouterLocation;
  to: RouterLocation;
  type: NavigationType;
  signal: AbortSignal;
};

export type RedirectResult = {
  type: 'redirect';
  to: string;
  replace?: boolean;
  state?: unknown;
};

export type BlockResult = {
  type: 'block';
  reason?: string;
};

export type BeforeNavigateResult =
  | void
  | true
  | false
  | RedirectResult
  | BlockResult;

export type BeforeNavigateHandler = (
  context: BeforeNavigateContext,
) => BeforeNavigateResult | Promise<BeforeNavigateResult>;
