import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores(['.next/**', '.vinext/**', '.wrangler*/**', 'dist/**', 'pages-dist/**', 'node_modules-partial/**', 'out/**', 'build/**', 'next-env.d.ts']),
]);

export default eslintConfig;
