/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    // Unit tests only; the browser suite in e2e/ runs with Playwright (npm run test:e2e).
    include: ["src/**/*.test.ts"],
  },
});
