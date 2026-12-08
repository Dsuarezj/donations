import { defineConfig } from "astro/config";
import { pwa } from "./integrations/pwa";

try {
  process.loadEnvFile();
} catch {
  // .env is optional: every setting has a default.
}

export default defineConfig({
  site: process.env.SITE_URL ?? "http://localhost:4321",
  base: process.env.BASE_PATH ?? "/",
  trailingSlash: "always",
  integrations: [pwa()]
});
