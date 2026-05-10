import type { BeforeNavigateContext, RouterLocation } from "../core/types";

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

export const IDLE_BLOCKER_STATE: BlockerState = {
  state: "idle",
  proceed: null,
  reset: null,
};

export type BlockerController = {
  block(context: BeforeNavigateContext): Promise<boolean>;
  cancelPending(options?: SettleOptions): void;
};

type SetBlockerState = (state: BlockerState) => void;

type SettleOptions = {
  resetState?: boolean;
};

type PendingBlocker = {
  id: number;
  settle(value: boolean, options?: SettleOptions): void;
};

export function createBlockerController(setState: SetBlockerState): BlockerController {
  let nextId = 0;
  let pending: PendingBlocker | null = null;

  function cancelPending(options: SettleOptions = {}): void {
    pending?.settle(false, options);
  }

  function block(context: BeforeNavigateContext): Promise<boolean> {
    cancelPending({ resetState: false });

    const id = nextId + 1;
    nextId = id;

    return new Promise<boolean>((resolve) => {
      let settled = false;

      function settle(value: boolean, options: SettleOptions = {}): void {
        if (settled) {
          return;
        }

        settled = true;
        context.signal.removeEventListener("abort", onAbort);

        if (pending?.id === id) {
          pending = null;

          if (options.resetState !== false) {
            setState(IDLE_BLOCKER_STATE);
          }
        }

        resolve(value);
      }

      function onAbort(): void {
        settle(false);
      }

      pending = { id, settle };

      if (context.signal.aborted) {
        settle(false);
        return;
      }

      context.signal.addEventListener("abort", onAbort, { once: true });

      setState({
        state: "blocked",
        from: context.from,
        to: context.to,
        proceed: () => {
          settle(true);
        },
        reset: () => {
          settle(false);
        },
      });
    });
  }

  return {
    block,
    cancelPending,
  };
}
