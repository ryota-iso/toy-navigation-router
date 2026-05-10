import { useEffect, useRef, useState } from "react";
import type { RouterLocation } from "../core/types";
import { useBeforeNavigate } from "./hooks";

export type BlockerState =
  | {
      state: "idle";
      proceed: null;
      reset: null;
    }
  | {
      state: "blocked";
      from: RouterLocation;
      to: RouterLocation;
      proceed: () => void;
      reset: () => void;
    };

const IDLE_BLOCKER_STATE: BlockerState = {
  state: "idle",
  proceed: null,
  reset: null,
};

export function useBlocker(enabled: boolean): BlockerState {
  const pendingRef = useRef<null | {
    resolve: (value: boolean) => void;
  }>(null);
  const [state, setState] = useState<BlockerState>(IDLE_BLOCKER_STATE);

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
        setState(IDLE_BLOCKER_STATE);
      };

      const onAbort = () => {
        cleanup();
        resolve(false);
      };

      context.signal.addEventListener("abort", onAbort, { once: true });

      setState({
        state: "blocked",
        from: context.from,
        to: context.to,
        proceed: () => {
          context.signal.removeEventListener("abort", onAbort);
          cleanup();
          resolve(true);
        },
        reset: () => {
          context.signal.removeEventListener("abort", onAbort);
          cleanup();
          resolve(false);
        },
      });
    });
  });

  return state;
}
