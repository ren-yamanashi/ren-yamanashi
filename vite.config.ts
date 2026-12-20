import { defineConfig } from "vite-plus";

export default defineConfig({
  fmt: {
    // src/build.ts が作るファイル。整形しても次の build で元に戻る
    ignorePatterns: ["README.md", "assets/**"],
    semi: true,
    printWidth: 100,
    trailingComma: "all",
  },
  lint: {
    env: {
      builtin: true,
    },
    ignorePatterns: ["node_modules", "assets"],
    options: {
      typeAware: true,
      typeCheck: true,
    },
  },
});
