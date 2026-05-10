import { RouterImpl } from "./router";
import type { CreateRouterOptions } from "./types";
import type { Router } from "./router";

export function createRouter(options: CreateRouterOptions): Router {
  return new RouterImpl(options);
}
