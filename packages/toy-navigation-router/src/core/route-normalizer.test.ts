import { describe, expect, it } from "vitest";
import { normalizeRoutes } from "./route-normalizer";

describe("normalizeRoutes", () => {
  it("generates route ids and full paths", () => {
    const routes = normalizeRoutes([
      {
        path: "/users",
        children: [{ path: ":id" }],
      },
    ]);

    expect(routes[0]?.id).toBe("users:0");
    expect(routes[0]?.fullPath).toBe("/users");
    expect(routes[1]?.id).toBe("users.$id:1");
    expect(routes[1]?.fullPath).toBe("/users/:id");
  });

  it("sets parent and children", () => {
    const routes = normalizeRoutes([
      {
        path: "/users",
        children: [{ path: ":id" }],
      },
    ]);

    expect(routes[0]?.parent).toBeNull();
    expect(routes[0]?.children).toEqual([routes[1]]);
    expect(routes[1]?.parent).toBe(routes[0]);
  });

  it("calculates score and keeps order", () => {
    const routes = normalizeRoutes([
      { path: "/users/:id" },
      { path: "/users/settings" },
      { path: "/" },
      { index: true },
    ]);

    expect(routes.map((route) => route.order)).toEqual([0, 1, 2, 3]);
    expect(routes[0]?.score).toBe(50);
    expect(routes[1]?.score).toBe(60);
    expect(routes[2]?.score).toBe(1);
    expect(routes[3]?.score).toBe(6);
  });

  it("normalizes trailing slashes except root", () => {
    const routes = normalizeRoutes([{ path: "/users/" }, { path: "/" }]);

    expect(routes[0]?.fullPath).toBe("/users");
    expect(routes[1]?.fullPath).toBe("/");
  });
});
