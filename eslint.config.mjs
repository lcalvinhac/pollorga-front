import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const tsFiles = ["**/*.ts", "**/*.tsx"];

const eslintConfig = [
  {
    ignores: [".next/**", ".claude/**", "convex/_generated/**", "next-env.d.ts"],
  },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  // Type-aware rules (step 2.5), limited to TypeScript sources.
  ...compat
    .extends("plugin:@typescript-eslint/recommended-type-checked")
    .map((config) => ({ ...config, files: tsFiles })),
  {
    files: tsFiles,
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: __dirname,
      },
    },
    rules: {
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/consistent-type-imports": "error",
      // React event handlers may be async; floating promises are still
      // caught by no-floating-promises inside them.
      "@typescript-eslint/no-misused-promises": [
        "error",
        { checksVoidReturn: { attributes: false } },
      ],
    },
  },
];

export default eslintConfig;
