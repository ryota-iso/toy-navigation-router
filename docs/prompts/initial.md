# 実装計画書: `toy-navigate-router`

## 目的

`toy-navigate-router` という名前の React SPA 向けルーティングライブラリを実装する。

この router は **Navigation API 専用** とする。`<a href="/path">` を使った navigation を `NavigateEvent` で捕捉して SPA 遷移に変換する。

Navigation API の `NavigateEvent.intercept()` は navigation を same-document navigation に変換できる。`precommitHandler` は `currentEntry` 更新前、つまり URL commit 前に実行されるため、遷移前 hook の実行場所として使う。なお `precommitHandler` は non-cancelable event では `SecurityError` になるため、`event.cancelable` を確認する。([MDNウェブドキュメント][1])

Vite+ は `vp check` で format / lint / type check をまとめて実行でき、`vp pack` は tsdown ベースで publishable package の library build に使える。([Vite+][2])

---

## 実装方針

### 採用する仕様

* package name: `toy-navigate-router`
* runtime dependency: 原則なし
* React は `peerDependencies`
* Navigation API のみ対応
* History API fallback は実装しない
* Navigation API 非対応環境では起動時に error を投げる
* 通常の `<a href="/path">` で SPA 遷移する
* route component は lazy import 対応
* nested route と `<Outlet />` を実装する
* 遷移前 hook として `useBeforeNavigate()` を実装する
* UI 制御しやすい blocking hook として `useBlocker()` を実装する
* React 側の state subscription は `useSyncExternalStore` を使う
* formatter / linter / package manager / build / test は Vite+ に寄せる
* 依存管理には、catalogMode: strict を使う

---

# 公開 API

## Core export

`src/index.ts`

```ts
export {
  createRouter,
  redirect,
  block,
  NavigationBlockedError,
  RouteNotFoundError,
  type Router,
  type CreateRouterOptions,
  type RouteObject,
  type RouteMatch,
  type RouterSnapshot,
  type RouterLocation,
  type NavigationType,
  type NavigateOptions,
  type NavigationOutcome,
  type BeforeNavigateContext,
  type BeforeNavigateHandler,
  type BeforeNavigateResult,
  type RedirectResult,
  type BlockResult,
};
```

## React export

`src/react.ts`

```ts
export {
  RouterProvider,
  Outlet,
  useRouter,
  useRouterState,
  useLocation,
  useMatches,
  useParams,
  useNavigate,
  useBeforeNavigate,
  useBlocker,
  type RouterProviderProps,
  type BlockerState,
};
```

---

# 利用例

## router 定義

```tsx
// src/router.ts
import { createRouter } from 'toy-navigate-router';

export const router = createRouter({
  routes: [
    {
      path: '/',
      component: () => import('./pages/Home'),
    },
    {
      path: '/users',
      component: () => import('./pages/Users'),
      children: [
        {
          path: ':id',
          component: () => import('./pages/UserDetail'),
        },
      ],
    },
    {
      path: '/settings',
      component: () => import('./pages/Settings'),
    },
    {
      path: '*',
      component: () => import('./pages/NotFound'),
    },
  ],
});
```

## React entry

```tsx
// src/main.tsx
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'toy-navigate-router/react';
import { router } from './router';

createRoot(document.getElementById('root')!).render(
  <RouterProvider router={router} fallback={<div>Loading...</div>} />,
);
```

## `<a>` による遷移

```tsx
export default function Home() {
  return (
    <main>
      <h1>Home</h1>

      <nav>
        <a href="/">Home</a>
        <a href="/users">Users</a>
        <a href="/users/1">User 1</a>
        <a href="/settings">Settings</a>
      </nav>
    </main>
  );
}
```

## nested route

```tsx
import { Outlet } from 'toy-navigate-router/react';

export default function Users() {
  return (
    <main>
      <h1>Users</h1>
      <Outlet />
    </main>
  );
}
```

## params

```tsx
import { useParams } from 'toy-navigate-router/react';

export default function UserDetail() {
  const params = useParams<{ id: string }>();

  return <div>User ID: {params.id}</div>;
}
```

## 遷移前 hook

```tsx
import { useBeforeNavigate } from 'toy-navigate-router/react';

export default function EditPage() {
  const [dirty, setDirty] = useState(false);

  useBeforeNavigate(dirty, async ({ from, to }) => {
    return window.confirm(
      `未保存の変更がある。${from.pathname} から ${to.pathname} に移動するか`,
    );
  });

  return <Editor onDirtyChange={setDirty} />;
}
```

## blocker hook

```tsx
import { useBlocker } from 'toy-navigate-router/react';

export default function EditPage() {
  const [dirty, setDirty] = useState(false);
  const blocker = useBlocker(dirty);

  return (
    <>
      <Editor onDirtyChange={setDirty} />

      {blocker.state === 'blocked' && (
        <div role="dialog">
          <p>未保存の変更がある</p>
          <button type="button" onClick={blocker.proceed}>
            移動する
          </button>
          <button type="button" onClick={blocker.reset}>
            キャンセル
          </button>
        </div>
      )}
    </>
  );
}
```

---

# ディレクトリ構成

テストは必要に応じてコロケーションに配置

```txt
toy-navigate-router/
  package.json
  tsconfig.json
  vite.config.ts

  src/
    index.ts
    react.ts

    core/
      component-cache.ts
      create-router.ts
      errors.ts
      matcher.ts
      navigation-api.ts
      navigation-result.ts
      route-normalizer.ts
      router.ts
      store.ts
      types.ts
      utils.ts

    drivers/
      navigation-driver.ts

    react/
      RouterProvider.tsx
      Outlet.tsx
      blocker.ts
      context.ts
      hooks.ts
      route-renderer.tsx
```

---

# package.json

```json
{
  "name": "toy-navigate-router",
  "version": "0.1.0",
  "type": "module",
  "sideEffects": false,
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "import": "./dist/index.js"
    },
    "./react": {
      "types": "./dist/react.d.ts",
      "import": "./dist/react.js"
    }
  },
  "files": ["dist"],
  "peerDependencies": {
    "react": ">=18",
    "react-dom": ">=18"
  },
  "dependencies": {},
  "devDependencies": {
    "vite-plus": "latest",
    "typescript": "latest",
    "react": "latest",
    "react-dom": "latest"
  }
}
```

CommonJS は不要。ESM のみ出力する。

---

# vite.config.ts

```ts
import { defineConfig } from 'vite-plus';

export default defineConfig({
  fmt: {},
  lint: {
    ignorePatterns: ['dist/**'],
    options: {
      typeAware: true,
      typeCheck: true,
    },
  },
  test: {
    include: ['test/**/*.test.ts', 'test/**/*.test.tsx'],
    environment: 'jsdom',
  },
  pack: {
    entry: ['src/index.ts', 'src/react.ts'],
    dts: true,
    format: ['esm'],
    sourcemap: true,
  },
});
```

検証コマンド。

```bash
vp install
vp check
vp test
vp pack
```

---

# tsconfig.json

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "verbatimModuleSyntax": true,
    "declaration": true,
    "declarationMap": true,
    "skipLibCheck": true
  },
  "include": ["src", "test", "vite.config.ts"]
}
```

---

# Core 型定義

`src/core/types.ts`

```ts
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
```

---

# helper

`src/core/navigation-result.ts`

```ts
import type { BlockResult, RedirectResult } from './types';

export function redirect(
  to: string,
  options: { replace?: boolean; state?: unknown } = {},
): RedirectResult {
  return {
    type: 'redirect',
    to,
    replace: options.replace,
    state: options.state,
  };
}

export function block(reason?: string): BlockResult {
  return {
    type: 'block',
    reason,
  };
}
```

---

# errors

`src/core/errors.ts`

```ts
export class NavigationBlockedError extends Error {
  readonly reason?: string;

  constructor(reason?: string) {
    super(reason ?? 'Navigation blocked');
    this.name = 'NavigationBlockedError';
    this.reason = reason;
  }
}

export class RouteNotFoundError extends Error {
  constructor(pathname: string) {
    super(`No route matched: ${pathname}`);
    this.name = 'RouteNotFoundError';
  }
}
```

---

# Navigation API 型

TypeScript の DOM 型と衝突しないよう、独自の最小型を使う。標準 DOM 型を再宣言しない。

`src/core/navigation-api.ts`

```ts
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
```

---

# route normalizer

`src/core/route-normalizer.ts`

## 目的

`RouteObject[]` を `RouteRecord[]` に正規化する。

## 要件

* `id` が指定されていない場合は安定した ID を生成する
* nested route の `parent` / `children` を設定する
* `fullPath` を生成する
* route の score を算出する
* 定義順 `order` を保持する
* path は正規化する
* trailing slash は root 以外で削除する

## path 仕様

対応する path。

```txt
/
users
/users
/users/:id
/posts/:postId/comments/:commentId
/files/*
*
```

## score

```txt
static segment: 30
dynamic segment: 20
splat segment: 0
index bonus: 5
root bonus: 1
```

static が dynamic より優先され、dynamic が splat より優先されるようにする。

---

# matcher

`src/core/matcher.ts`

## API

```ts
export function matchRoutes(
  routes: RouteRecord[],
  pathname: string,
): RouteMatch[] | null;
```

## 方針

全 `RouteRecord` の `fullPath` に対して match し、最も score が高い route を採用する。score が同じ場合は `order` が小さい、つまり定義順が早い route を優先する。

採用 route が見つかったら、`parent` を辿って ancestry を作り、`RouteMatch[]` として返す。

## params

* `:id` は named param として扱う
* `*` は `params['*']` に入れる
* URL decode する
* query string と hash は matching に使わない

## unknown route

* `*` route がある場合は match する
* `*` route がない場合は `null` を返す
* `router.canMatch(pathname)` は `matchRoutes(...) !== null` を返す

---

# store

`src/core/store.ts`

```ts
export type Listener = () => void;

export class RouterStore<TSnapshot> {
  private snapshot: TSnapshot;
  private listeners = new Set<Listener>();

  constructor(initialSnapshot: TSnapshot) {
    this.snapshot = initialSnapshot;
  }

  getSnapshot = (): TSnapshot => {
    return this.snapshot;
  };

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);

    return () => {
      this.listeners.delete(listener);
    };
  };

  setSnapshot(next: TSnapshot): void {
    this.snapshot = next;

    for (const listener of this.listeners) {
      listener();
    }
  }
}
```

---

# component cache

`src/core/component-cache.ts`

```ts
import type { ComponentType } from 'react';
import type { RouteRecord } from './types';

export class ComponentCache {
  private cache = new Map<string, ComponentType<unknown>>();

  async load(route: RouteRecord): Promise<ComponentType<unknown> | null> {
    if (!route.component) return null;

    const cached = this.cache.get(route.id);
    if (cached) return cached;

    const mod = await route.component();
    const component = mod.default;

    this.cache.set(route.id, component);

    return component;
  }

  get(routeId: string): ComponentType<unknown> | null {
    return this.cache.get(routeId) ?? null;
  }
}
```

---

# Router interface

`src/core/router.ts`

```ts
import type { ComponentType } from 'react';
import type {
  BeforeNavigateHandler,
  CreateRouterOptions,
  NavigateOptions,
  NavigationOutcome,
  RouteMatch,
  RouterSnapshot,
} from './types';
import type {
  ToyNavigateEvent,
  ToyNavigationPrecommitController,
} from './navigation-api';

export type Listener = () => void;

export type PreparedTransition = {
  from: RouterSnapshot['location'];
  to: RouterSnapshot['location'];
  type: RouterSnapshot['navigation'] extends infer T
    ? T extends { type: infer U }
      ? U
      : never
    : never;
  matches: RouteMatch[];
};

export type PrepareNavigationInput = {
  event: ToyNavigateEvent;
  controller: ToyNavigationPrecommitController;
};

export type PrepareNavigationResult =
  | {
      type: 'allow';
      transition: PreparedTransition;
    }
  | {
      type: 'blocked';
      reason?: string;
    }
  | {
      type: 'redirect';
      to: string;
      replace?: boolean;
      state?: unknown;
    };

export type Router = {
  start(): void;
  stop(): void;

  subscribe(listener: Listener): () => void;
  getSnapshot(): RouterSnapshot;

  navigate(
    to: string | URL,
    options?: NavigateOptions,
  ): Promise<NavigationOutcome>;

  canMatch(pathname: string): boolean;
  match(pathname: string): RouteMatch[];

  registerBeforeNavigateHook(handler: BeforeNavigateHandler): () => void;

  prepareNavigation(
    input: PrepareNavigationInput,
  ): Promise<PrepareNavigationResult>;

  commitPreparedNavigation(
    transition: PreparedTransition,
    signal: AbortSignal,
  ): Promise<void>;

  getLoadedComponent(routeId: string): ComponentType<unknown> | null;
};
```

---

# RouterImpl

`src/core/router.ts` に `RouterImpl` を実装する。

## 内部フィールド

```ts
private started = false;
private routes: RouteRecord[];
private store: RouterStore<RouterSnapshot>;
private componentCache = new ComponentCache();
private beforeNavigateHooks = new Set<BeforeNavigateHandler>();
private driver: NavigationDriver;
```

## 初期 snapshot

```ts
const initialSnapshot: RouterSnapshot = {
  status: 'initial',
  location: {
    href: '',
    pathname: '/',
    search: '',
    hash: '',
    state: null,
    key: '',
  },
  matches: [],
  error: null,
  navigation: null,
  blocker: null,
};
```

## start

```ts
start(): void {
  if (this.started) return;

  this.driver.start();
  this.started = true;

  void this.initializeFromCurrentLocation();
}
```

## stop

```ts
stop(): void {
  if (!this.started) return;

  this.driver.stop();
  this.started = false;
}
```

## initializeFromCurrentLocation

初回 page load では `navigate` event に頼らず、現在 URL を明示的に resolve する。

処理順。

```txt
1. window.location.href から RouterLocation を作る
2. match する
3. status を loading にする
4. match した route component を import する
5. 成功したら idle
6. 失敗したら error
```

---

# Navigation driver

`src/drivers/navigation-driver.ts`

## API

```ts
export type NavigationDriver = {
  kind: 'navigation';
  start(): void;
  stop(): void;
};
```

## 実装方針

```ts
export function createNavigationDriver(router: Router): NavigationDriver {
  const navigation = getNavigation();

  function start(): void {
    navigation.addEventListener('navigate', onNavigate);
  }

  function stop(): void {
    navigation.removeEventListener('navigate', onNavigate);
  }

  function onNavigate(event: ToyNavigateEvent): void {
    if (!shouldIntercept(event, router)) {
      return;
    }

    if (!event.cancelable) {
      return;
    }

    event.intercept({
      focusReset: 'after-transition',
      scroll: 'after-transition',

      async precommitHandler(controller) {
        const result = await router.prepareNavigation({
          event,
          controller,
        });

        if (result.type === 'blocked') {
          throw new NavigationBlockedError(result.reason);
        }

        if (result.type === 'redirect') {
          controller.redirect(result.to, {
            history: result.replace ? 'replace' : 'push',
            state: result.state,
          });
          return;
        }

        controller.addHandler(async () => {
          await router.commitPreparedNavigation(
            result.transition,
            event.signal,
          );
        });
      },
    });
  }

  return {
    kind: 'navigation',
    start,
    stop,
  };
}
```

## shouldIntercept

```ts
function shouldIntercept(event: ToyNavigateEvent, router: Router): boolean {
  if (!event.canIntercept) return false;
  if (event.downloadRequest) return false;

  const destination = new URL(event.destination.url);

  if (destination.origin !== window.location.origin) {
    return false;
  }

  return router.canMatch(destination.pathname);
}
```

## 挙動

* same-origin のみ intercept する
* external link は browser default に任せる
* download は browser default に任せる
* `canIntercept === false` は browser default に任せる
* route が match しない URL は browser default に任せる
* SPA 404 を使う場合は利用者が `path: '*'` route を定義する

---

# navigation flow

## `<a href="/settings">`

```txt
user clicks <a href="/settings">
  -> browser emits NavigateEvent
  -> navigation-driver receives event
  -> shouldIntercept(event, router)
  -> event.intercept({ precommitHandler })
  -> router.prepareNavigation()
  -> useBeforeNavigate hooks run
  -> target route components preload
  -> browser commits URL
  -> controller.addHandler() runs
  -> router.commitPreparedNavigation()
  -> React rerenders
```

## `useNavigate`

```txt
useNavigate()
  -> router.navigate('/settings')
  -> navigation.navigate('/settings')
  -> browser emits NavigateEvent
  -> same flow as <a href>
```

`router.navigate()` は直接 router state を変更しない。必ず Navigation API の `navigate()` を使い、`navigate` event 経由に統一する。

---

# before navigate hook

## 型

```ts
export type BeforeNavigateContext = {
  from: RouterLocation;
  to: RouterLocation;
  type: NavigationType;
  signal: AbortSignal;
};

export type BeforeNavigateResult =
  | void
  | true
  | false
  | RedirectResult
  | BlockResult;
```

## result 正規化

```ts
type NavigationDecision =
  | { type: 'allow' }
  | { type: 'blocked'; reason?: string }
  | { type: 'redirect'; to: string; replace?: boolean; state?: unknown };

function normalizeBeforeNavigateResult(
  result: BeforeNavigateResult,
): NavigationDecision {
  if (result === undefined || result === true) {
    return { type: 'allow' };
  }

  if (result === false) {
    return { type: 'blocked' };
  }

  if (result.type === 'block') {
    return {
      type: 'blocked',
      reason: result.reason,
    };
  }

  if (result.type === 'redirect') {
    return {
      type: 'redirect',
      to: result.to,
      replace: result.replace,
      state: result.state,
    };
  }

  return { type: 'allow' };
}
```

## 実行順

登録順に直列実行する。

```txt
hook 1
  -> allow なら次へ
  -> block なら終了
  -> redirect なら終了
hook 2
hook 3
```

---

# useBeforeNavigate

`src/react/hooks.ts`

```ts
export function useBeforeNavigate(
  enabled: boolean,
  handler: BeforeNavigateHandler,
): void {
  const router = useRouter();
  const handlerRef = useRef(handler);

  useLayoutEffect(() => {
    handlerRef.current = handler;
  });

  useEffect(() => {
    if (!enabled) return;

    return router.registerBeforeNavigateHook((context) => {
      return handlerRef.current(context);
    });
  }, [router, enabled]);
}
```

## 要件

* `enabled === false` では登録しない
* component unmount 時に unregister する
* `handler` identity の変化だけで unregister / register しない
* async handler を許可する
* `false` を返したら navigation を block する
* `block(reason)` を返したら navigation を block する
* `redirect(to)` を返したら redirect する

---

# useBlocker

`src/react/blocker.ts`

## API

```ts
export type BlockerState =
  | {
      state: 'idle';
      proceed: null;
      reset: null;
    }
  | {
      state: 'blocked';
      from: RouterLocation;
      to: RouterLocation;
      proceed: () => void;
      reset: () => void;
    };

export function useBlocker(enabled: boolean): BlockerState;
```

## 実装方針

`useBeforeNavigate` を内部で使う。navigation が発生したら Promise を作り、UI 側の `proceed()` / `reset()` で resolve する。

```tsx
export function useBlocker(enabled: boolean): BlockerState {
  const pendingRef = useRef<null | {
    resolve: (value: boolean) => void;
  }>(null);

  const [state, setState] = useState<BlockerState>({
    state: 'idle',
    proceed: null,
    reset: null,
  });

  useEffect(() => {
    return () => {
      pendingRef.current?.resolve(false);
      pendingRef.current = null;
    };
  }, []);

  useBeforeNavigate(enabled, (context) => {
    pendingRef.current?.resolve(false);

    return new Promise<boolean>((resolve) => {
      pendingRef.current = { resolve };

      const cleanup = () => {
        pendingRef.current = null;
        setState({
          state: 'idle',
          proceed: null,
          reset: null,
        });
      };

      const onAbort = () => {
        cleanup();
        resolve(false);
      };

      context.signal.addEventListener('abort', onAbort, { once: true });

      setState({
        state: 'blocked',
        from: context.from,
        to: context.to,
        proceed: () => {
          context.signal.removeEventListener('abort', onAbort);
          cleanup();
          resolve(true);
        },
        reset: () => {
          context.signal.removeEventListener('abort', onAbort);
          cleanup();
          resolve(false);
        },
      });
    });
  });

  return state;
}
```

---

# React context

`src/react/context.ts`

```tsx
import { createContext } from 'react';
import type { Router } from '../core/router';

export const RouterContext = createContext<Router | null>(null);
```

---

# RouterProvider

`src/react/RouterProvider.tsx`

```tsx
import type { ReactNode } from 'react';
import { useEffect } from 'react';
import type { Router } from '../core/router';
import { RouterContext } from './context';
import { RouteRenderer } from './route-renderer';

export type RouterProviderProps = {
  router: Router;
  fallback?: ReactNode;
  errorFallback?: (error: unknown) => ReactNode;
};

export function RouterProvider({
  router,
  fallback = null,
  errorFallback,
}: RouterProviderProps) {
  useEffect(() => {
    router.start();

    return () => {
      router.stop();
    };
  }, [router]);

  return (
    <RouterContext.Provider value={router}>
      <RouteRenderer fallback={fallback} errorFallback={errorFallback} />
    </RouterContext.Provider>
  );
}
```

---

# hooks

`src/react/hooks.ts`

```tsx
import { useContext, useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { RouterContext } from './context';
import type {
  BeforeNavigateHandler,
  NavigateOptions,
  NavigationOutcome,
  RouteMatch,
  RouterLocation,
  RouterSnapshot,
} from '../core/types';
import type { Router } from '../core/router';

export function useRouter(): Router {
  const router = useContext(RouterContext);

  if (!router) {
    throw new Error('useRouter must be used inside RouterProvider.');
  }

  return router;
}

export function useRouterState(): RouterSnapshot {
  const router = useRouter();

  return useSyncExternalStore(
    router.subscribe,
    router.getSnapshot,
    router.getSnapshot,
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
  const params = Object.assign({}, ...matches.map((match) => match.params));

  return params as TParams;
}

export function useNavigate(): (
  to: string | URL,
  options?: NavigateOptions,
) => Promise<NavigationOutcome> {
  const router = useRouter();

  return router.navigate;
}

export function useBeforeNavigate(
  enabled: boolean,
  handler: BeforeNavigateHandler,
): void {
  const router = useRouter();
  const handlerRef = useRef(handler);

  useLayoutEffect(() => {
    handlerRef.current = handler;
  });

  useEffect(() => {
    if (!enabled) return;

    return router.registerBeforeNavigateHook((context) => {
      return handlerRef.current(context);
    });
  }, [router, enabled]);
}
```

---

# Outlet rendering

## route-renderer

`src/react/route-renderer.tsx`

```tsx
import type { ReactNode } from 'react';
import { OutletContext } from './Outlet';
import { Outlet } from './Outlet';
import { useRouterState } from './hooks';

type RouteRendererProps = {
  fallback: ReactNode;
  errorFallback?: (error: unknown) => ReactNode;
};

export function RouteRenderer({
  fallback,
  errorFallback,
}: RouteRendererProps) {
  const snapshot = useRouterState();

  if (snapshot.status === 'initial' || snapshot.status === 'loading') {
    return <>{fallback}</>;
  }

  if (snapshot.status === 'error') {
    return <>{errorFallback?.(snapshot.error) ?? null}</>;
  }

  return (
    <OutletContext.Provider value={{ depth: 0 }}>
      <Outlet />
    </OutletContext.Provider>
  );
}
```

## Outlet

`src/react/Outlet.tsx`

```tsx
import { createContext, useContext } from 'react';
import { useRouter, useRouterState } from './hooks';

export type OutletContextValue = {
  depth: number;
};

export const OutletContext = createContext<OutletContextValue>({
  depth: 0,
});

export function Outlet(): React.ReactElement | null {
  const router = useRouter();
  const snapshot = useRouterState();
  const outlet = useContext(OutletContext);

  const match = snapshot.matches[outlet.depth];

  if (!match) {
    return null;
  }

  const Component = router.getLoadedComponent(match.route.id);
  const nextDepth = outlet.depth + 1;

  if (!Component) {
    return (
      <OutletContext.Provider value={{ depth: nextDepth }}>
        <Outlet />
      </OutletContext.Provider>
    );
  }

  return (
    <OutletContext.Provider value={{ depth: nextDepth }}>
      <Component />
    </OutletContext.Provider>
  );
}
```

---

# Router.navigate

`RouterImpl` に実装する。

```ts
async navigate(
  to: string | URL,
  options: NavigateOptions = {},
): Promise<NavigationOutcome> {
  try {
    const navigation = getNavigation();

    const result = navigation.navigate(String(to), {
      history: options.replace ? 'replace' : 'push',
      state: options.state,
      info: options.info,
    });

    await result.finished;

    return { type: 'success' };
  } catch (error) {
    if (error instanceof NavigationBlockedError) {
      return {
        type: 'blocked',
        reason: error.reason,
      };
    }

    return {
      type: 'error',
      error,
    };
  }
}
```

---

# Router.prepareNavigation

処理順。

```txt
1. current snapshot を取得する
2. from location を取得する
3. event.destination.url から to location を作る
4. status を checking にする
5. beforeNavigate hooks を登録順に実行する
6. block なら status blocked にして result blocked を返す
7. redirect なら result redirect を返す
8. target route を match する
9. status を loading にする
10. target route components を preload する
11. result allow を返す
```

重要な仕様。

* `precommitHandler` 内で実行する
* block / redirect は URL commit 前に決定する
* component preload 中に `signal.aborted` なら commit しない
* import error は snapshot status `error` にする

---

# Router.commitPreparedNavigation

```ts
async commitPreparedNavigation(
  transition: PreparedTransition,
  signal: AbortSignal,
): Promise<void> {
  if (signal.aborted) {
    return;
  }

  this.store.setSnapshot({
    status: 'idle',
    location: transition.to,
    matches: transition.matches,
    error: null,
    navigation: null,
    blocker: null,
  });
}
```

---

# createRouter

`src/core/create-router.ts`

```ts
import { RouterImpl } from './router';
import type { CreateRouterOptions, Router } from './types';

export function createRouter(options: CreateRouterOptions): Router {
  return new RouterImpl(options);
}
```

---

# 受け入れ基準

## `<a>` 遷移

以下が full reload なしで SPA 遷移する。

```tsx
<a href="/">Home</a>
<a href="/users">Users</a>
<a href="/users/1">User 1</a>
<a href="/settings">Settings</a>
```

## `<Link>` 不在

以下は存在しない。

```ts
import { Link } from 'toy-navigate-router/react';
```

## Navigation API 非対応環境

`navigation` がない環境では起動時に以下の error を投げる。

```txt
Navigation API is required. toy-navigate-router does not support History API fallback.
```

## params

`/users/:id` で以下が動作する。

```tsx
const params = useParams<{ id: string }>();
console.log(params.id);
```

## programmatic navigation

```tsx
const navigate = useNavigate();

await navigate('/settings');
```

が Navigation API 経由で遷移する。

## before navigate

```tsx
useBeforeNavigate(true, () => false);
```

で遷移が block される。

```tsx
useBeforeNavigate(true, () => block('dirty form'));
```

で遷移が block される。

```tsx
useBeforeNavigate(true, () => redirect('/login'));
```

で redirect される。

## blocker

```tsx
const blocker = useBlocker(true);
```

で blocked state になり、`proceed()` で遷移継続、`reset()` で遷移拒否できる。

## loader 系 API 不在

以下は存在しない。

```ts
loader
action
beforeEnter
beforeLeave
useRouteData
```

---

# テスト計画

## matcher.test.ts

* `/` が root に match する
* static route が match する
* dynamic segment が params を返す
* splat が `params['*']` を返す
* nested route が ancestry matches を返す
* static route が dynamic route より優先される
* dynamic route が splat route より優先される
* trailing slash が正規化される
* `*` route が unknown path を受ける

## route-normalizer.test.ts

* `id` が自動生成される
* `fullPath` が生成される
* parent / children が設定される
* score が算出される
* order が保持される

## store.test.ts

* `getSnapshot()` が現在 snapshot を返す
* `subscribe()` で listener が呼ばれる
* unsubscribe 後は listener が呼ばれない

## router.test.ts

* `createRouter()` が Router を返す
* `start()` が current location を初期化する
* Navigation API 非対応時に error を投げる
* `canMatch()` が route match 可否を返す
* `registerBeforeNavigateHook()` が hook を登録、解除する
* hook が `false` を返すと block される
* hook が `redirect()` を返すと redirect result になる
* hook は登録順に直列実行される
* 最初の block で後続 hook は実行されない

## navigation-driver.test.ts

* same-origin URL は intercept する
* cross-origin URL は intercept しない
* download request は intercept しない
* `canIntercept === false` は intercept しない
* `event.cancelable === false` は precommit intercept しない
* route に match しない URL は intercept しない
* `*` route がある場合は unknown URL を intercept する

## react-hooks.test.tsx

* `useRouter()` が Router を返す
* Provider 外の `useRouter()` は error
* `useLocation()` が current location を返す
* `useParams()` が params を返す
* `useNavigate()` が router.navigate を呼ぶ
* `useBeforeNavigate()` が mount 時に登録する
* `useBeforeNavigate()` が unmount 時に解除する
* `enabled === false` では登録しない
* `useBlocker()` が blocked state を返す
* `blocker.proceed()` が true resolve
* `blocker.reset()` が false resolve
* unmount 時に pending blocker が false resolve される

---

# 実装ステップ

## Step 1: scaffold

作成する。

```txt
package.json
tsconfig.json
vite.config.ts
src/index.ts
src/react.ts
```

## Step 2: core types

作成する。

```txt
src/core/types.ts
src/core/errors.ts
src/core/navigation-result.ts
src/core/navigation-api.ts
```

## Step 3: route normalizer

作成する。

```txt
src/core/route-normalizer.ts
```

`normalizeRoutes(routes: RouteObject[]): RouteRecord[]` を実装する。

## Step 4: matcher

作成する。

```txt
src/core/matcher.ts
```

`matchRoutes(routes, pathname)` を実装する。

## Step 5: store

作成する。

```txt
src/core/store.ts
```

`RouterStore` を実装する。

## Step 6: component cache

作成する。

```txt
src/core/component-cache.ts
```

lazy component cache を実装する。

## Step 7: RouterImpl

作成する。

```txt
src/core/router.ts
src/core/create-router.ts
```

router state、navigation preparation、commit、hook registration を実装する。

## Step 8: Navigation driver

作成する。

```txt
src/drivers/navigation-driver.ts
```

`window.navigation` の `navigate` event を購読し、same-origin route navigation を intercept する。

## Step 9: React provider

作成する。

```txt
src/react/context.ts
src/react/RouterProvider.tsx
```

## Step 10: React hooks

作成する。

```txt
src/react/hooks.ts
```

## Step 11: Outlet renderer

作成する。

```txt
src/react/Outlet.tsx
src/react/route-renderer.tsx
```

## Step 12: blocker

作成する。

```txt
src/react/blocker.ts
```

## Step 13: exports

`src/index.ts`

```ts
export * from './core/create-router';
export * from './core/router';
export * from './core/types';
export * from './core/navigation-result';
export * from './core/errors';
```

`src/react.ts`

```ts
export * from './react/RouterProvider';
export * from './react/Outlet';
export * from './react/hooks';
export * from './react/blocker';
```

## Step 14: tests

`vp test` で通す。

```bash
vp check
vp test
vp pack
```

---

# 実装上の禁止事項

* `Link` コンポーネントを作らない
* `<a>` に click handler を注入しない
* History API fallback を作らない
* `popstate` handler を作らない
* `hashchange` router を作らない
* `loader` を作らない
* `action` を作らない
* `beforeEnter` を作らない
* `useRouteData` を作らない
* `path-to-regexp` を入れない
* `history` package を入れない
* state 管理 library を入れない
* runtime dependency を増やさない

---

# 最終成果物

以下を満たしたら完了。

```txt
toy-navigate-router
  - Navigation API only
  - fallbackなし
  - <a href>でSPA遷移
  - Linkなし
  - loader/action/beforeEnter/useRouteDataなし
  - useBeforeNavigateあり
  - useBlockerあり
  - nested Outletあり
  - useNavigate/useLocation/useParams/useMatchesあり
  - runtime dependencyなし
  - Vite+でcheck/test/pack可能
```

[1]: https://developer.mozilla.org/en-US/docs/Web/API/NavigateEvent/intercept "NavigateEvent: intercept() method - Web APIs | MDN"
[2]: https://viteplus.dev/guide/check "Check | The Unified Toolchain for the Web"
