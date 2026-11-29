// [E7-D4-T1]: Define messages sent from client to server
export type ClientMessage =
  | { type: "toggle-bookmark"; evidenceId: string }
  | { type: "request-state" };

// [E7-D4-T1]: Define messages sent from server to client
export type ServerMessage =
  | { type: "welcome"; name: string }
  | { type: "workspace-state"; bookmarks: string[] }
  | { type: "bookmarks-updated"; bookmarks: string[] }
  | { type: "presence-updated"; names: string[] };
