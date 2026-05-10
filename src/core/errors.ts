export class NavigationBlockedError extends Error {
  readonly reason?: string;

  constructor(reason?: string) {
    super(reason ?? 'Navigation blocked');
    this.name = 'NavigationBlockedError';

    if (reason !== undefined) {
      this.reason = reason;
    }
  }
}

export class RouteNotFoundError extends Error {
  constructor(pathname: string) {
    super(`No route matched: ${pathname}`);
    this.name = 'RouteNotFoundError';
  }
}
