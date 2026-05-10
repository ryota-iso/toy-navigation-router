import { defineConfig } from 'vite-plus';

export default defineConfig({
  fmt: {},
  lint: {
    ignorePatterns: ['dist/**'],
    options: {
      typeAware: true,
      typeCheck: true,
    },
  },
  test: {
    include: ['test/**/*.test.ts', 'test/**/*.test.tsx'],
    environment: 'jsdom',
  },
  pack: {
    entry: ['src/index.ts', 'src/react.ts'],
    dts: true,
    format: ['esm'],
    sourcemap: true,
  },
});
