import { createRouter } from "toy-navigation-router";

export const router = createRouter({
  routes: [
    {
      path: "/",
      component: () => import("./pages/page"),
    },
    {
      path: "/users",
      component: () => import("./pages/users/page"),
      children: [
        {
          path: ":id",
          component: () => import("./pages/users/[id]/page"),
        },
      ],
    },
    {
      path: "/settings",
      component: () => import("./pages/settings/page"),
    },
    {
      path: "*",
      component: () => import("./pages/not-found/page"),
    },
  ],
});
