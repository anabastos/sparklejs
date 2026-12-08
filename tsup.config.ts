import { defineConfig } from 'tsup';

export default defineConfig({
  entry: { index: 'src/index.ts', react: 'src/react.tsx' },
  format: ['esm', 'cjs'],
  dts: true,
  clean: true,
  sourcemap: true,
  treeshake: true,
  // one self-contained file per entry: the docs vendor `dist/index.js` directly
  splitting: false,
  external: ['react'],
});
