import { describe, expect, it } from "vitest";
import {
  CrossOriginRedirectError,
  NavigationApiUnavailableError,
  NavigationBlockedError,
  RouteNotFoundError,
  RouterProviderMissingError,
  ToyNavigationRouterError,
} from "./errors";

describe("router errors", () => {
  it.each([
    new NavigationApiUnavailableError(),
    new NavigationBlockedError("dirty form"),
    new RouteNotFoundError("/unknown"),
    new CrossOriginRedirectError("https://example.com/login"),
    new RouterProviderMissingError(),
  ])("$name inherits from ToyNavigationRouterError", (error) => {
    expect(error).toBeInstanceOf(ToyNavigationRouterError);
    expect(error).toBeInstanceOf(Error);
  });

  it("keeps details on navigation blocked errors", () => {
    const error = new NavigationBlockedError("dirty form");

    expect(error.reason).toBe("dirty form");
    expect(error.message).toBe("dirty form");
  });

  it("keeps details on cross-origin redirect errors", () => {
    const error = new CrossOriginRedirectError("https://example.com/login");

    expect(error.to).toBe("https://example.com/login");
    expect(error.message).toBe("Cross-origin redirects are not allowed: https://example.com/login");
  });
});
