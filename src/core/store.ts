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
