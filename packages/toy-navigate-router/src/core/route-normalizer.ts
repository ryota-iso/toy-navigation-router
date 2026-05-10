import type { RouteObject, RouteRecord } from "./types";

const ROOT_PATH = "/";

type NormalizeContext = {
  order: number;
  records: RouteRecord[];
};

export function normalizeRoutes(routes: RouteObject[]): RouteRecord[] {
  const context: NormalizeContext = {
    order: 0,
    records: [],
  };

  for (const route of routes) {
    normalizeRoute(route, null, context);
  }

  return context.records;
}

function normalizeRoute(
  route: RouteObject,
  parent: RouteRecord | null,
  context: NormalizeContext,
): RouteRecord {
  const path = normalizeRoutePath(route.path, route.index === true);
  const fullPath = normalizeFullPath(path, parent, route.index === true);
  const order = context.order;

  context.order += 1;

  const record: RouteRecord = {
    id: route.id ?? createRouteId(fullPath, order),
    path,
    fullPath,
    index: route.index === true,
    parent,
    children: [],
    score: scorePath(fullPath, route.index === true),
    order,
    ...(route.component ? { component: route.component } : {}),
    ...(route.errorComponent ? { errorComponent: route.errorComponent } : {}),
    ...(route.meta ? { meta: route.meta } : {}),
  };

  if (parent) {
    parent.children.push(record);
  }

  context.records.push(record);

  for (const child of route.children ?? []) {
    normalizeRoute(child, record, context);
  }

  return record;
}

function normalizeRoutePath(path: string | undefined, index: boolean): string {
  if (index) {
    return "";
  }

  if (!path) {
    return "";
  }

  if (path === ROOT_PATH || path === "*") {
    return path;
  }

  return trimTrailingSlash(path);
}

function normalizeFullPath(path: string, parent: RouteRecord | null, index: boolean): string {
  if (index || path === "") {
    return parent?.fullPath ?? ROOT_PATH;
  }

  if (path === "*") {
    return parent ? joinPaths(parent.fullPath, path) : "*";
  }

  if (path.startsWith(ROOT_PATH)) {
    return trimTrailingSlash(path);
  }

  return joinPaths(parent?.fullPath ?? ROOT_PATH, path);
}

function joinPaths(base: string, path: string): string {
  if (base === "*") {
    return path;
  }

  const normalizedBase = base === ROOT_PATH ? "" : trimTrailingSlash(base);
  const normalizedPath = path.replace(/^\/+/, "");

  return trimTrailingSlash(`${normalizedBase}/${normalizedPath}`);
}

function trimTrailingSlash(path: string): string {
  if (path === ROOT_PATH) {
    return path;
  }

  return path.replace(/\/+$/, "") || ROOT_PATH;
}

function createRouteId(fullPath: string, order: number): string {
  const normalized = fullPath
    .replace(/^\//, "")
    .replaceAll("/", ".")
    .replaceAll(":", "$")
    .replaceAll("*", "$splat");

  return normalized ? `${normalized}:${order}` : `root:${order}`;
}

function scorePath(fullPath: string, index: boolean): number {
  let score = fullPath === ROOT_PATH ? 1 : 0;

  for (const segment of getSegments(fullPath)) {
    if (segment === "*") {
      score += 0;
    } else if (segment.startsWith(":")) {
      score += 20;
    } else {
      score += 30;
    }
  }

  if (index) {
    score += 5;
  }

  return score;
}

function getSegments(path: string): string[] {
  if (path === ROOT_PATH) {
    return [];
  }

  if (path === "*") {
    return ["*"];
  }

  return path.replace(/^\//, "").split("/").filter(Boolean);
}
