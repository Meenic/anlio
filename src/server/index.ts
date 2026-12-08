import { routePartykitRequest } from "partyserver";
import { ROOM_CODE_PATTERN } from "../shared/protocol";

export { Room } from "./room";

// Only /parties/* reaches this Worker (`run_worker_first` in wrangler.jsonc);
// everything else is served from static assets.
export default {
  async fetch(request, env) {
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
