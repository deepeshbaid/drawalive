import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "test",
  testMatch: "*.spec.js",
  timeout: 45000,
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:4370",
    channel: process.env.CI ? "chromium" : "chrome",
    launchOptions: { args: ["--enable-unsafe-swiftshader"] },
  },
  webServer: {
    command: "npm run preview -- --port 4370 --host 127.0.0.1 --strictPort",
    url: "http://127.0.0.1:4370/",
  },
});
