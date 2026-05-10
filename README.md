# toy-navigate-router

Navigation API 専用の小さな React SPA router。

## 特徴

- `<a>` による SPA 遷移
- `useSyncExternalStore` による router state subscription
- runtime dependency なし

## 基本的な使い方

### router を作成

```tsx
// src/router.ts
import { createRouter } from "toy-navigate-router";

export const router = createRouter({
  routes: [
    {
      path: "/",
      component: () => import("./pages/page"),
    },
    {
      path: "/users",
      component: () => import("./pages/users/page"),
      children: [
        {
          path: ":id",
          component: () => import("./pages/users/[id]/page"),
        },
      ],
    },
    {
      path: "/settings",
      component: () => import("./pages/settings/page"),
    },
    {
      path: "*",
      component: () => import("./pages/not-found/page"),
    },
  ],
});
```

### React に接続

```tsx
// src/main.tsx
import { createRoot } from "react-dom/client";
import { RouterProvider } from "toy-navigate-router/react";
import { router } from "./router";

createRoot(document.getElementById("root")!).render(
  <RouterProvider
    router={router}
    fallback={<div>Loading...</div>}
    errorFallback={(error) => (
      <div role="alert">
        {error instanceof Error ? error.message : "Unknown router error"}
      </div>
    )}
  />,
);
```

### ページ遷移

same-origin で route に一致する `<a href>` は router によって intercept される。

```tsx
export function Navigation() {
  return (
    <nav>
      <a href="/">Home</a>
      <a href="/users">Users</a>
      <a href="/users/1">User 1</a>
      <a href="/settings">Settings</a>
    </nav>
  );
}
```

### nested route を描画する

親 route の component で `<Outlet />` を置くと、次の depth の route component が描画される。

```tsx
import { Outlet } from "toy-navigate-router/react";

export default function UsersPage() {
  return (
    <main>
      <h1>Users</h1>
      <Outlet />
    </main>
  );
}
```

### path parameter を読む

```tsx
import { useParams } from "toy-navigate-router/react";

export default function UserDetailPage() {
  const params = useParams<{ id: string }>();

  return <div>User ID: {params.id}</div>;
}
```

### programmatic navigation

```tsx
import { useNavigate } from "toy-navigate-router/react";

export function SaveButton() {
  const navigate = useNavigate();

  return (
    <button
      type="button"
      onClick={async () => {
        const result = await navigate("/settings", { replace: true });

        if (result.type === "blocked") {
          console.log(result.reason);
        }
      }}
    >
      Save
    </button>
  );
}
```

## RouteObject

```ts
type RouteObject = {
  id?: string;
  path?: string;
  index?: boolean;
  component?: () => Promise<{ default: ComponentType<unknown> }>;
  children?: RouteObject[];
  errorComponent?: () => Promise<{ default: ComponentType<unknown> }>;
  meta?: Record<string, unknown>;
};
```

`path` は以下の形式に対応する。

- `/users` のような static segment
- `:id` のような dynamic segment
- `*` のような splat segment
- `index: true` の index route

## 遷移前 hook

`useBeforeNavigate` は navigation の commit 前に呼ばれる。戻り値で遷移の許可、ブロック、redirect を制御できる。

```tsx
import { block, redirect } from "toy-navigate-router";
import { useBeforeNavigate } from "toy-navigate-router/react";

export function Guard({ signedIn }: { signedIn: boolean }) {
  useBeforeNavigate(true, ({ to }) => {
    if (to.pathname.startsWith("/settings") && !signedIn) {
      return redirect("/");
    }

    if (to.pathname === "/danger") {
      return block("Danger page is blocked");
    }
  });

  return null;
}
```

`useBeforeNavigate(enabled, handler)` の `handler` は以下を返せる。

- `undefined` / `true`: 許可
- `false`: ブロック
- `block(reason)`: 理由付きでブロック
- `redirect(to, options)`: redirect

cross-origin redirect は許可されない。

## blocker hook

`useBlocker` は未保存フォームなどで確認 UI を出したい場合に使う。

```tsx
import { useState } from "react";
import { useBlocker } from "toy-navigate-router/react";

export function EditPage() {
  const [dirty, setDirty] = useState(false);
  const blocker = useBlocker(dirty);

  return (
    <>
      <textarea onChange={() => setDirty(true)} />

      {blocker.state === "blocked" && (
        <div role="dialog" aria-modal="true">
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

## React hooks

`toy-navigate-router/react` から以下を利用できる。

- `RouterProvider`
- `Outlet`
- `useRouter`
- `useRouterState`
- `useLocation`
- `useMatches`
- `useParams`
- `useNavigate`
- `useBeforeNavigate`
- `useBlocker`

## Core API

`toy-navigate-router` から以下を利用できる。

- `createRouter`
- `redirect`
- `block`
- `NavigationApiUnavailableError`
- `NavigationBlockedError`
- `RouteNotFoundError`
- `CrossOriginRedirectError`
- `RouterProviderMissingError`
- `ToyNavigateRouterError`

## workspace 構成

```txt
packages/toy-navigate-router
examples/basic
```

`packages/toy-navigate-router` が library 本体、`examples/basic` が Vite + React の動作確認用 example。
