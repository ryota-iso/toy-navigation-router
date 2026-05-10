import { describe, expect, it, vi } from "vitest";
import { RouterStore } from "./store";

describe("RouterStore", () => {
  it("returns current snapshot", () => {
    const store = new RouterStore({ value: 1 });

    expect(store.getSnapshot()).toEqual({ value: 1 });
  });

  it("notifies subscribed listeners", () => {
    const store = new RouterStore({ value: 1 });
    const listener = vi.fn();

    store.subscribe(listener);
    store.setSnapshot({ value: 2 });

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("does not notify unsubscribed listeners", () => {
    const store = new RouterStore({ value: 1 });
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);

    unsubscribe();
    store.setSnapshot({ value: 2 });

    expect(listener).not.toHaveBeenCalled();
  });
});
