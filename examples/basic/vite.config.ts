import { defineConfig } from "vite-plus";

const routerPackage = new URL("../../packages/toy-navigation-router/src/", import.meta.url)
  .pathname;

export default defineConfig({
  resolve: {
    alias: [
      {
        find: /^toy-navigation-router\/react$/,
        replacement: `${routerPackage}react.ts`,
      },
      {
        find: /^toy-navigation-router$/,
        replacement: `${routerPackage}index.ts`,
      },
    ],
  },
  fmt: {
    ignorePatterns: ["dist/**"],
  },
  lint: {
    options: {
      typeAware: true,
      typeCheck: true,
    },
  },
});
