import type { ReactNode } from "react";
import { Outlet, OutletContext } from "./outlet";
import { useRouterState } from "./hooks";

type RouteRendererProps = {
  fallback: ReactNode;
  errorFallback?: ((error: unknown) => ReactNode) | undefined;
};

export function RouteRenderer({ fallback, errorFallback }: RouteRendererProps) {
  const snapshot = useRouterState();

  if (snapshot.status === "initial" || snapshot.status === "loading") {
    return <>{fallback}</>;
  }

  if (snapshot.status === "error") {
    return <>{errorFallback?.(snapshot.error) ?? null}</>;
  }

  return (
    <OutletContext.Provider value={{ depth: 0 }}>
      <Outlet />
    </OutletContext.Provider>
  );
}
