export class ToyNavigateRouterError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ToyNavigateRouterError";
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class NavigationApiUnavailableError extends ToyNavigateRouterError {
  constructor() {
    super("Navigation API is required. toy-navigate-router does not support History API fallback.");
    this.name = "NavigationApiUnavailableError";
  }
}

export class NavigationBlockedError extends ToyNavigateRouterError {
  readonly reason?: string;

  constructor(reason?: string) {
    super(reason ?? "Navigation blocked");
    this.name = "NavigationBlockedError";

    if (reason !== undefined) {
      this.reason = reason;
    }
  }
}

export class RouteNotFoundError extends ToyNavigateRouterError {
  constructor(pathname: string) {
    super(`No route matched: ${pathname}`);
    this.name = "RouteNotFoundError";
  }
}

export class CrossOriginRedirectError extends ToyNavigateRouterError {
  readonly to: string;

  constructor(to: string) {
    super(`Cross-origin redirects are not allowed: ${to}`);
    this.name = "CrossOriginRedirectError";
    this.to = to;
  }
}

export class RouterProviderMissingError extends ToyNavigateRouterError {
  constructor() {
    super("useRouter must be used inside RouterProvider.");
    this.name = "RouterProviderMissingError";
  }
}
