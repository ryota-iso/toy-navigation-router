import { describe, expect, it } from "vitest";
import { mergeParams } from "./hooks";

describe("react hook helpers", () => {
  it("merges params in match order", () => {
    const params = mergeParams([
      {
        route: {
          id: "parent",
          path: "",
          fullPath: "/",
          index: false,
          parent: null,
          children: [],
          score: 0,
          order: 0,
        },
        params: { orgId: "acme" },
        pathname: "/",
      },
      {
        route: {
          id: "child",
          path: "",
          fullPath: "/users/:id",
          index: false,
          parent: null,
          children: [],
          score: 0,
          order: 1,
        },
        params: { id: "1" },
        pathname: "/users/1",
      },
    ]);

    expect(params).toEqual({ orgId: "acme", id: "1" });
  });
});
