module.exports = {
  root: true,
  env: { browser: true, es2022: true, node: true },
  ignorePatterns: ["coverage/", "dist/", "graphify-out/", "e2e/.output*/", "playwright-report/", "test-results/"],
  parserOptions: { ecmaVersion: "latest", sourceType: "module", ecmaFeatures: { jsx: true } },
  extends: ["eslint:recommended"],
  overrides: [{
    files: ["**/*.ts", "**/*.tsx"],
    parser: "@typescript-eslint/parser",
    extends: ["plugin:@typescript-eslint/recommended"],
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_", varsIgnorePattern: "^_" }]
    },
  }, {
    files: ["src/**/*.ts", "src/**/*.tsx"],
    plugins: ["react-hooks"],
    rules: { "react-hooks/rules-of-hooks": "error" },
  }],
};
