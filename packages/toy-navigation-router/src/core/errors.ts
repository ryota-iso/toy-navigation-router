export class ToyNavigationRouterError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ToyNavigationRouterError";
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class NavigationApiUnavailableError extends ToyNavigationRouterError {
  constructor() {
    super(
      "Navigation API is required. toy-navigation-router does not support History API fallback.",
    );
    this.name = "NavigationApiUnavailableError";
  }
}

export class NavigationBlockedError extends ToyNavigationRouterError {
  readonly reason?: string;

  constructor(reason?: string) {
    super(reason ?? "Navigation blocked");
    this.name = "NavigationBlockedError";

    if (reason !== undefined) {
      this.reason = reason;
    }
  }
}

export class RouteNotFoundError extends ToyNavigationRouterError {
  constructor(pathname: string) {
    super(`No route matched: ${pathname}`);
    this.name = "RouteNotFoundError";
  }
}

export class CrossOriginRedirectError extends ToyNavigationRouterError {
  readonly to: string;

  constructor(to: string) {
    super(`Cross-origin redirects are not allowed: ${to}`);
    this.name = "CrossOriginRedirectError";
    this.to = to;
  }
}

export class RouterProviderMissingError extends ToyNavigationRouterError {
  constructor() {
    super("useRouter must be used inside RouterProvider.");
    this.name = "RouterProviderMissingError";
  }
}
