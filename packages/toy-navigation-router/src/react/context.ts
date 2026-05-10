import { createContext } from "react";
import type { Router } from "../core/router";

export const RouterContext = createContext<Router | null>(null);
