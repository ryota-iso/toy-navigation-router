import { useEffect, useRef, useState } from "react";
import type { BlockerController, BlockerState } from "./blocker-controller";
import { createBlockerController, IDLE_BLOCKER_STATE } from "./blocker-controller";
import { useBeforeNavigate } from "./hooks";

export type { BlockerState };

export function useBlocker(enabled: boolean): BlockerState {
  const [state, setState] = useState<BlockerState>(IDLE_BLOCKER_STATE);
  const controllerRef = useRef<BlockerController | null>(null);

  if (!controllerRef.current) {
    controllerRef.current = createBlockerController(setState);
  }

  useEffect(() => {
    const controller = controllerRef.current;

    return () => {
      controller?.cancelPending({ resetState: false });
    };
  }, []);

  useBeforeNavigate(enabled, (context) => {
    return controllerRef.current?.block(context) ?? false;
  });

  return state;
}
