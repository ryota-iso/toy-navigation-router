import type { ComponentType } from 'react';
import type { RouteRecord } from './types';

export class ComponentCache {
  private cache = new Map<string, ComponentType<unknown>>();

  async load(route: RouteRecord): Promise<ComponentType<unknown> | null> {
    if (!route.component) {
      return null;
    }

    const cached = this.cache.get(route.id);

    if (cached) {
      return cached;
    }

    const mod = await route.component();
    const component = mod.default;

    this.cache.set(route.id, component);

    return component;
  }

  get(routeId: string): ComponentType<unknown> | null {
    return this.cache.get(routeId) ?? null;
  }
}
