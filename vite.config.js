import { defineConfig } from "vite";

const DEFAULT_SITE_URL = "https://trippleaisysytems.github.io/MAKAO-RESIDENCIES/";
const SITE_URL = process.env.VITE_SITE_URL
  ? process.env.VITE_SITE_URL.replace(/\/?$/, "/")
  : DEFAULT_SITE_URL;

export default defineConfig({
  base: process.env.VITE_BASE_PATH || "/",
  plugins: [
    {
      name: "stamp-og-site-url",
      transformIndexHtml(html) {
        return SITE_URL === DEFAULT_SITE_URL
          ? html
          : html.replaceAll(DEFAULT_SITE_URL, SITE_URL);
      },
    },
  ],
  server: {
    host: "0.0.0.0",
    port: 3000,
  },
  build: {
    rolldownOptions: {
      onwarn(warning, warn) {
        // React Router marks its browser entry as a client component. This is a client-only bundle.
        if (
          warning.code === "MODULE_LEVEL_DIRECTIVE" &&
          warning.message.includes("use client") &&
          warning.message.includes("react-router")
        )
          return;
        warn(warning);
      },
    },
  },
});
