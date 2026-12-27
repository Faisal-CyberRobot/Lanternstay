import path from "node:path";
import { defineConfig } from "vitest/config";
export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname) } },
  test: { include: ["tests/unit/**/*.test.ts", "tests/api/**/*.test.ts"], env: { DATABASE_PATH: ":memory:" } },
});
