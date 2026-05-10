export class NavigationBlockedError extends Error {
  readonly reason?: string;

  constructor(reason?: string) {
    super(reason ?? "Navigation blocked");
    this.name = "NavigationBlockedError";

    if (reason !== undefined) {
      this.reason = reason;
    }
  }
}

export class RouteNotFoundError extends Error {
  constructor(pathname: string) {
    super(`No route matched: ${pathname}`);
    this.name = "RouteNotFoundError";
  }
}

export class CrossOriginRedirectError extends Error {
  readonly to: string;

  constructor(to: string) {
    super(`Cross-origin redirects are not allowed: ${to}`);
    this.name = "CrossOriginRedirectError";
    this.to = to;
  }
}
