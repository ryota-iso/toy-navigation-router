import { createContext, useContext } from "react";
import type { ReactElement } from "react";
import { useRouter, useRouterState } from "./hooks";

export type OutletContextValue = {
  depth: number;
};

export const OutletContext = createContext<OutletContextValue>({
  depth: 0,
});

export function Outlet(): ReactElement | null {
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
