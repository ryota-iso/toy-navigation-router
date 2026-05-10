import type { ReactNode } from "react";
import { useEffect } from "react";
import type { Router } from "../core/router";
import { RouterContext } from "./context";
import { RouteRenderer } from "./route-renderer";

export type RouterProviderProps = {
  router: Router;
  fallback?: ReactNode;
  errorFallback?: ((error: unknown) => ReactNode) | undefined;
};

export function RouterProvider({ router, fallback = null, errorFallback }: RouterProviderProps) {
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
