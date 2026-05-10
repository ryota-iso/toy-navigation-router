import type { RouteMatch, RouteRecord } from "./types";

type PatternMatch = {
  params: Record<string, string>;
  pathname: string;
};

export function matchRoutes(routes: RouteRecord[], pathname: string): RouteMatch[] | null {
  const normalizedPathname = normalizePathname(pathname);
  const candidates = routes
    .map((route) => {
      const match = matchPattern(route.fullPath, normalizedPathname, true);

      return match ? { route, match } : null;
    })
    .filter((candidate) => candidate !== null)
    .sort((a, b) => b.route.score - a.route.score || a.route.order - b.route.order);

  const selected = candidates[0];

  if (!selected) {
    return null;
  }

  return getAncestry(selected.route).map((route) => {
    const match =
      route === selected.route
        ? selected.match
        : matchPattern(route.fullPath, normalizedPathname, false);

    return {
      route,
      params: match?.params ?? {},
      pathname: match?.pathname ?? "/",
    };
  });
}

function getAncestry(route: RouteRecord): RouteRecord[] {
  const ancestry: RouteRecord[] = [];
  let current: RouteRecord | null = route;

  while (current) {
    ancestry.push(current);
    current = current.parent;
  }

  return ancestry.reverse();
}

function matchPattern(pattern: string, pathname: string, end: boolean): PatternMatch | null {
  if (pattern === "*") {
    return {
      params: { "*": decodePathname(pathname.replace(/^\//, "")) },
      pathname,
    };
  }

  const patternSegments = getSegments(pattern);
  const pathnameSegments = getSegments(pathname);
  const params: Record<string, string> = {};
  let consumed = 0;

  if (patternSegments.length === 0) {
    if (end && pathnameSegments.length > 0) {
      return null;
    }

    return {
      params,
      pathname: "/",
    };
  }

  for (const [index, patternSegment] of patternSegments.entries()) {
    const pathnameSegment = pathnameSegments[index];

    if (patternSegment === "*") {
      const rest = pathnameSegments.slice(index).join("/");

      params["*"] = decodePathname(rest);
      consumed = pathnameSegments.length;

      return {
        params,
        pathname: buildPathname(pathnameSegments.slice(0, consumed)),
      };
    }

    if (pathnameSegment === undefined) {
      return null;
    }

    if (patternSegment.startsWith(":")) {
      params[patternSegment.slice(1)] = decodePathname(pathnameSegment);
      consumed = index + 1;
      continue;
    }

    if (patternSegment !== pathnameSegment) {
      return null;
    }

    consumed = index + 1;
  }

  if (end && consumed !== pathnameSegments.length) {
    return null;
  }

  return {
    params,
    pathname: buildPathname(pathnameSegments.slice(0, consumed)),
  };
}

function normalizePathname(pathname: string): string {
  const url = new URL(pathname, "http://toy.local");
  const normalized = url.pathname.replace(/\/+$/, "");

  return normalized || "/";
}

function getSegments(pathname: string): string[] {
  if (pathname === "/" || pathname === "") {
    return [];
  }

  return pathname.replace(/^\//, "").split("/").filter(Boolean);
}

function buildPathname(segments: string[]): string {
  return segments.length > 0 ? `/${segments.join("/")}` : "/";
}

function decodePathname(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
