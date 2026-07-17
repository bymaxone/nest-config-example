import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import prettier from 'eslint-config-prettier'
import globals from 'globals'

// Repo-wide flat config: a single source of truth that lints the root toolchain
// today and every app under apps/* once they land, without per-app duplication.
export default tseslint.config(
  {
    ignores: [
      '**/dist',
      '**/.next',
      '**/coverage',
      '**/node_modules',
      '**/*.d.ts',
      'docs/design_system.html',
      '**/.stryker-tmp',
      '**/reports',
    ],
  },
  js.configs.recommended,
  {
    // Root-level config scripts (eslint.config.mjs, commitlint.config.mjs, ...) run
    // under Node and are not covered by the type-checked TypeScript block below.
    files: ['**/*.{js,cjs,mjs}'],
    languageOptions: {
      globals: { ...globals.node },
    },
  },
  {
    files: ['**/*.{ts,tsx,mts,cts}'],
    extends: [...tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      globals: { ...globals.node },
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  prettier,
)
