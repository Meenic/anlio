import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Builds the client into the directory wrangler serves as static assets.
export default defineConfig({
  plugins: [react()],
  build: { outDir: "dist/client" },
});
