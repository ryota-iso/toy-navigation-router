export type ToyNavigationResult = {
  committed: Promise<unknown>;
  finished: Promise<unknown>;
};

export type ToyNavigationEntry = {
  key?: string;
  getState?: () => unknown;
};

export type ToyNavigation = {
  currentEntry?: ToyNavigationEntry;
  addEventListener: (
    type: 'navigate',
    listener: (event: ToyNavigateEvent) => void,
  ) => void;
  removeEventListener: (
    type: 'navigate',
    listener: (event: ToyNavigateEvent) => void,
  ) => void;
  navigate: (
    url: string,
    options?: {
      history?: 'auto' | 'push' | 'replace';
      state?: unknown;
      info?: unknown;
    },
  ) => ToyNavigationResult;
};

export type ToyNavigationDestination = {
  url: string;
  key?: string;
  getState?: () => unknown;
};

export type ToyNavigationPrecommitController = {
  redirect: (
    url: string,
    options?: {
      history?: 'auto' | 'push' | 'replace';
      state?: unknown;
    },
  ) => void;
  addHandler: (handler: () => void | Promise<void>) => void;
};

export type ToyNavigateEvent = Event & {
  canIntercept: boolean;
  destination: ToyNavigationDestination;
  downloadRequest: string | null;
  navigationType: 'push' | 'replace' | 'reload' | 'traverse';
  signal: AbortSignal;
  intercept: (options: {
    focusReset?: 'after-transition' | 'manual';
    scroll?: 'after-transition' | 'manual';
    handler?: () => void | Promise<void>;
    precommitHandler?: (
      controller: ToyNavigationPrecommitController,
    ) => void | Promise<void>;
  }) => void;
};

export function getNavigation(): ToyNavigation {
  const navigation = (globalThis as { navigation?: ToyNavigation }).navigation;

  if (!navigation) {
    throw new Error(
      'Navigation API is required. toy-navigate-router does not support History API fallback.',
    );
  }

  return navigation;
}
