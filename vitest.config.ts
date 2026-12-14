import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

// Room tests run in workerd; every other test runs in Node.
const ROOM_TESTS = "src/server/room.test.ts";

export default defineConfig({
  test: {
    projects: [
      {
        test: { name: "node", include: ["src/**/*.test.ts"], exclude: [ROOM_TESTS] },
      },
      {
        plugins: [cloudflareTest({ wrangler: { configPath: "./wrangler.jsonc" } })],
        test: { name: "room", include: [ROOM_TESTS] },
      },
    ],
  },
});
