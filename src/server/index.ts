import { routePartykitRequest } from "partyserver";
import { NEW_ROOM_PATH, ROOM_CODE_PATTERN } from "../shared/protocol";
import { newRoomCode } from "./codes";

export { Room } from "./room";

// Codes to try before giving up when each one is in use.
const CLAIM_TRIES = 5;

// Only /parties/* reaches this Worker (`run_worker_first` in wrangler.jsonc);
// everything else is served from static assets.
export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname === NEW_ROOM_PATH) {
      if (request.method !== "POST") {
        return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
      }
      for (let i = 0; i < CLAIM_TRIES; i++) {
        const code = newRoomCode();
        if (await env.Room.getByName(code).claim()) return Response.json({ code });
      }
      return new Response("No free room code", { status: 503 });
    }
    const response = await routePartykitRequest(request, env, {
      // Rooms only speak WebSocket, and only with a valid code.
      onBeforeConnect: (_req, { name }) =>
        ROOM_CODE_PATTERN.test(name)
          ? undefined
          : new Response("Invalid room code", { status: 400 }),
      onBeforeRequest: () => new Response("Not found", { status: 404 }),
    });
    return response ?? new Response("Not found", { status: 404 });
  },
} satisfies ExportedHandler<Env>;
