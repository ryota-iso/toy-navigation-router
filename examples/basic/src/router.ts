import { createRouter } from "toy-navigate-router";

export const router = createRouter({
  routes: [
    {
      path: "/",
      component: () => import("./pages/home"),
    },
    {
      path: "/users",
      component: () => import("./pages/users"),
      children: [
        {
          path: ":id",
          component: () => import("./pages/user-detail"),
        },
      ],
    },
    {
      path: "/settings",
      component: () => import("./pages/settings"),
    },
    {
      path: "*",
      component: () => import("./pages/not-found"),
    },
  ],
});
