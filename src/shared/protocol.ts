// Room codes: 4–6 letters, uppercase.
export const ROOM_CODE_PATTERN = /^[A-Z]{4,6}$/;
export const NAME_MAX_LENGTH = 20;

// PartyServer routes /parties/<party>/<room>; "room" is the kebab-cased `Room` binding.
export const PARTY = "room";

export type Player = {
  id: string;
  name: string;
  isHost: boolean;
};

export type ClientMessage = { type: "join"; name: string };

export type ServerMessage =
  | { type: "state"; roomCode: string; players: Player[] }
  | { type: "error"; message: string };
