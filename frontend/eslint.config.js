import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      // Data loading and auth bootstrapping intentionally run in effects and
      // set state after the request resolves. The React 19 lint rule treats
      // every setState in an effect as a bug, which is too strict for this
      // small app with no data-fetching library.
      "react-hooks/set-state-in-effect": "off",
      // Context files export a provider component plus a hook by design.
      "react-refresh/only-export-components": ["warn", { allowConstantExport: true, allowExportNames: ["useAuth", "useCart", "useToast"] }],
    },
  },
])
