import { describe, expect, it, vi } from "vitest";
import { createBlockerController, IDLE_BLOCKER_STATE } from "./blocker-controller";
import type { BlockerState } from "./blocker-controller";
import type { BeforeNavigateContext, RouterLocation } from "../core/types";

describe("blocker controller", () => {
  it("resolves false and resets state when the navigation aborts", async () => {
    const setState = vi.fn();
    const controller = createBlockerController(setState);
    const abortController = new AbortController();
    const removeEventListener = vi.spyOn(abortController.signal, "removeEventListener");
    const promise = controller.block(createContext("/from", "/to", abortController.signal));

    expect(getBlockedState(setState, 0).to).toMatchObject({ pathname: "/to" });

    abortController.abort();

    await expect(promise).resolves.toBe(false);
    expect(removeEventListener).toHaveBeenCalledTimes(1);
    expect(setState).toHaveBeenLastCalledWith(IDLE_BLOCKER_STATE);
  });

  it("does not let stale blockers reset the current blocked state", async () => {
    const setState = vi.fn();
    const controller = createBlockerController(setState);
    const firstAbortController = new AbortController();
    const secondAbortController = new AbortController();
    const first = controller.block(createContext("/from", "/first", firstAbortController.signal));
    const firstState = getBlockedState(setState, 0);
    const second = controller.block(
      createContext("/from", "/second", secondAbortController.signal),
    );
    const secondState = getBlockedState(setState, 1);

    await expect(first).resolves.toBe(false);
    expect(secondState.to).toMatchObject({ pathname: "/second" });

    firstAbortController.abort();
    firstState.reset();

    expect(setState).toHaveBeenCalledTimes(2);
    expect(setState).toHaveBeenLastCalledWith(secondState);

    secondState.reset();

    await expect(second).resolves.toBe(false);
    expect(setState).toHaveBeenLastCalledWith(IDLE_BLOCKER_STATE);
  });

  it("proceeds and resets through the shared settlement path", async () => {
    const proceedSetState = vi.fn();
    const proceedController = createBlockerController(proceedSetState);
    const proceed = proceedController.block(createContext("/from", "/to"));
    const proceedState = getBlockedState(proceedSetState, 0);

    proceedState.proceed();
    proceedState.proceed();

    await expect(proceed).resolves.toBe(true);
    expect(proceedSetState).toHaveBeenLastCalledWith(IDLE_BLOCKER_STATE);

    const resetSetState = vi.fn();
    const resetController = createBlockerController(resetSetState);
    const reset = resetController.block(createContext("/from", "/to"));
    const resetState = getBlockedState(resetSetState, 0);

    resetState.reset();
    resetState.reset();

    await expect(reset).resolves.toBe(false);
    expect(resetSetState).toHaveBeenLastCalledWith(IDLE_BLOCKER_STATE);
  });

  it("can cancel pending blockers without resetting state on unmount", async () => {
    const setState = vi.fn();
    const controller = createBlockerController(setState);
    const promise = controller.block(createContext("/from", "/to"));

    controller.cancelPending({ resetState: false });

    await expect(promise).resolves.toBe(false);
    expect(setState).toHaveBeenCalledTimes(1);
    expect(getBlockedState(setState, 0).to).toMatchObject({ pathname: "/to" });
  });
});

function getBlockedState(
  setState: ReturnType<typeof vi.fn>,
  callIndex: number,
): Extract<BlockerState, { state: "blocked" }> {
  const state = setState.mock.calls[callIndex]?.[0] as BlockerState | undefined;

  if (!state || state.state !== "blocked") {
    throw new Error(`Expected blocked state at call index ${callIndex}`);
  }

  return state;
}

function createContext(
  from: string,
  to: string,
  signal = new AbortController().signal,
): BeforeNavigateContext {
  return {
    from: createLocation(from),
    to: createLocation(to),
    type: "push",
    signal,
  };
}

function createLocation(pathname: string): RouterLocation {
  return {
    href: `https://toy.local${pathname}`,
    pathname,
    search: "",
    hash: "",
    state: null,
    key: "",
  };
}
