import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Builds the client into the directory wrangler serves as static assets.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: { outDir: "dist/client" },
});
