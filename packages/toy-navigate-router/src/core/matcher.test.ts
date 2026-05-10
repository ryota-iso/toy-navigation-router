import { describe, expect, it } from "vitest";
import { matchRoutes } from "./matcher";
import { normalizeRoutes } from "./route-normalizer";

describe("matchRoutes", () => {
  it("matches root", () => {
    const routes = normalizeRoutes([{ path: "/" }]);
    const matches = matchRoutes(routes, "/");

    expect(matches?.map((match) => match.route.fullPath)).toEqual(["/"]);
  });

  it("matches static routes", () => {
    const routes = normalizeRoutes([{ path: "/settings" }]);
    const matches = matchRoutes(routes, "/settings");

    expect(matches?.[0]?.route.fullPath).toBe("/settings");
  });

  it("returns params for dynamic segments", () => {
    const routes = normalizeRoutes([{ path: "/users/:id" }]);
    const matches = matchRoutes(routes, "/users/1");

    expect(matches?.[0]?.params).toEqual({ id: "1" });
  });

  it("returns params for splat routes", () => {
    const routes = normalizeRoutes([{ path: "/files/*" }]);
    const matches = matchRoutes(routes, "/files/a/b.txt");

    expect(matches?.[0]?.params).toEqual({ "*": "a/b.txt" });
  });

  it("returns ancestry matches for nested routes", () => {
    const routes = normalizeRoutes([
      {
        path: "/users",
        children: [{ path: ":id" }],
      },
    ]);
    const matches = matchRoutes(routes, "/users/1");

    expect(matches?.map((match) => match.route.fullPath)).toEqual(["/users", "/users/:id"]);
    expect(matches?.map((match) => match.pathname)).toEqual(["/users", "/users/1"]);
  });

  it("prefers static routes over dynamic routes", () => {
    const routes = normalizeRoutes([{ path: "/users/:id" }, { path: "/users/settings" }]);
    const matches = matchRoutes(routes, "/users/settings");

    expect(matches?.[0]?.route.fullPath).toBe("/users/settings");
  });

  it("prefers dynamic routes over splat routes", () => {
    const routes = normalizeRoutes([{ path: "/users/*" }, { path: "/users/:id" }]);
    const matches = matchRoutes(routes, "/users/1");

    expect(matches?.[0]?.route.fullPath).toBe("/users/:id");
  });

  it("normalizes trailing slash before matching", () => {
    const routes = normalizeRoutes([{ path: "/users" }]);
    const matches = matchRoutes(routes, "/users/");

    expect(matches?.[0]?.route.fullPath).toBe("/users");
  });

  it("matches unknown paths with splat route", () => {
    const routes = normalizeRoutes([{ path: "*" }]);
    const matches = matchRoutes(routes, "/unknown/path");

    expect(matches?.[0]?.route.fullPath).toBe("*");
    expect(matches?.[0]?.params).toEqual({ "*": "unknown/path" });
  });
});
