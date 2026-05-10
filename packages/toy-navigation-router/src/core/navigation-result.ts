import type { BlockResult, RedirectResult } from "./types";

export function redirect(
  to: string,
  options: { replace?: boolean; state?: unknown } = {},
): RedirectResult {
  return {
    type: "redirect",
    to,
    ...(options.replace !== undefined ? { replace: options.replace } : {}),
    ...(options.state !== undefined ? { state: options.state } : {}),
  };
}

export function block(reason?: string): BlockResult {
  return {
    type: "block",
    ...(reason !== undefined ? { reason } : {}),
  };
}
