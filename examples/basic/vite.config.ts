import { defineConfig } from "vite-plus";

const routerPackage = new URL("../../packages/toy-navigate-router/src/", import.meta.url).pathname;

export default defineConfig({
  resolve: {
    alias: [
      {
        find: /^toy-navigate-router\/react$/,
        replacement: `${routerPackage}react.ts`,
      },
      {
        find: /^toy-navigate-router$/,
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
