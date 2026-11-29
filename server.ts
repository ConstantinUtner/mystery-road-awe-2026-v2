import express from "express";
import type { Request, Response, NextFunction } from "express";
// [E7-D2-T1]: Import WebSocket server library
import { WebSocket, WebSocketServer } from "ws";
// [E7-D4-T1]: Import shared message protocol
import type { ClientMessage, ServerMessage } from "./shared/protocol";
// [E7-D9-T1]: Import evidence data for bookmark validation
import evidence from "./public/data/evidence.json";

const app = express();
const port = 3001;
const dataDirectory = `${import.meta.dirname}/public/data`;

async function simulateApiConditions(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const delay = Number(req.query.delay ?? 0);

  if (delay > 0 && delay <= 5000) {
    await new Promise((resolve) => setTimeout(resolve, delay));
  }

  if (req.query.error === "true") {
    res.status(500).json({ message: "Simulierter Serverfehler" });
    return;
  }

  next();
}

app.get("/api/case", simulateApiConditions, (_req, res) => {
  res.sendFile(`${dataDirectory}/case.json`);
});

app.get("/api/evidence", simulateApiConditions, (_req, res) => {
  res.sendFile(`${dataDirectory}/evidence.json`);
});

app.get("/api/people", simulateApiConditions, (_req, res) => {
  res.sendFile(`${dataDirectory}/people.json`);
});

app.get("/api/locations", simulateApiConditions, (_req, res) => {
  res.sendFile(`${dataDirectory}/locations.json`);
});

app.get("/api/timeline", simulateApiConditions, (_req, res) => {
  res.sendFile(`${dataDirectory}/timeline.json`);
});

// [E7-D2-T1]: Store HTTP server for WebSocket integration
const server = app.listen(port, "127.0.0.1", () => {
  console.log(`API läuft auf http://127.0.0.1:${port}`);
});

// [E7-D2-T1]: Attach WebSocket server to HTTP server
const wss = new WebSocketServer({ server });

// [E7-D5-T1]: Store shared workspace state and session connections
const workspace = {
  bookmarks: new Set<string>(),
  connections: new Map<WebSocket, string>(),
};

// [E7-D3-T1]: Generate a unique random display name
function generateDisplayName(): string {
  let displayName: string;

  do {
    const number = Math.floor(Math.random() * 10000);
    displayName = `Investigator-${number}`;
    // [E7-D5-T1]: Check names within the workspace session
  } while ([...workspace.connections.values()].includes(displayName));

  return displayName;
}

// [E7-D5-T1]: Broadcast a message to all workspace connections
function broadcastToWorkspace(message: ServerMessage) {
  for (const client of workspace.connections.keys()) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(message));
    }
  }
}

// [E7-D5-T1]: Broadcast the current workspace participants
function broadcastParticipants() {
  const message: ServerMessage = {
    type: "presence-updated",
    names: [...workspace.connections.values()],
  };

  broadcastToWorkspace(message);
}

// [E7-D5-T1]: Send the current workspace state to one client
function sendWorkspaceState(socket: WebSocket) {
  const message: ServerMessage = {
    type: "workspace-state",
    bookmarks: [...workspace.bookmarks],
  };

  socket.send(JSON.stringify(message));
}

// [E7-D6-T1]: Add or remove a shared bookmark
// [E7-D7-T1]: Each bookmark is either present or absent
function toggleBookmark(evidenceId: string) {
  if (workspace.bookmarks.has(evidenceId)) {
    workspace.bookmarks.delete(evidenceId);
  } else {
    workspace.bookmarks.add(evidenceId);
  }
}

// [E7-D6-T1]: Broadcast updated bookmarks to all workspace clients
function broadcastWorkspaceState() {
  const message: ServerMessage = {
    type: "bookmarks-updated",
    bookmarks: [...workspace.bookmarks],
  };

  broadcastToWorkspace(message);
}

// [E7-D9-T1]: Send an error message to the requesting client
function sendError(socket: WebSocket, error: string) {
  const message: ServerMessage = {
    type: "error",
    message: error,
  };

  socket.send(JSON.stringify(message));
}

wss.on("connection", (socket) => {
  console.log("WebSocket: open");

  // [E7-D5-T1]: Add client to the workspace session
  const displayName = generateDisplayName();
  workspace.connections.set(socket, displayName);

  // [E7-D4-T1]: Send typed welcome message
  const welcomeMessage: ServerMessage = {
    type: "welcome",
    name: displayName,
  };

  socket.send(JSON.stringify(welcomeMessage));

  // [E7-D5-T1]: Send initial workspace state to the new client
  sendWorkspaceState(socket);

  // [E7-D3-T1]: Update all connected clients
  broadcastParticipants();

  // [E7-D4-T1]: Receive typed client messages
  socket.on("message", (rawMessage) => {
    let message: ClientMessage;

    // [E7-D9-T1]: Reject malformed JSON
    try {
      message = JSON.parse(rawMessage.toString());
    } catch {
      sendError(socket, "Invalid JSON");
      return;
    }

    // [E7-D9-T1]: Reject invalid message structures
    if (!message || typeof message !== "object") {
      sendError(socket, "Invalid message format");
      return;
    }

    // [E7-D9-T1]: Reject unknown message types
    if (
      message.type !== "request-state" &&
      message.type !== "toggle-bookmark"
    ) {
      sendError(socket, "Unknown message type");
      return;
    }

    // [E7-D5-T1]: Return the current workspace state on request
    if (message.type === "request-state") {
      sendWorkspaceState(socket);
    }

    // [E7-D6-T1]: Process bookmark toggle and broadcast new state
    if (message.type === "toggle-bookmark") {
      // [E7-D9-T1]: Validate evidence ID type
      if (typeof message.evidenceId !== "string") {
        sendError(socket, "Invalid evidence ID");
        return;
      }

      // [E7-D9-T1]: Check if evidence exists in the case data
      const evidenceExists = evidence.some(
        (item) => item.id === message.evidenceId,
      );

      if (!evidenceExists) {
        sendError(socket, "Unknown evidence ID");
        return;
      }

      toggleBookmark(message.evidenceId);
      broadcastWorkspaceState();
    }
  });

  socket.on("close", () => {
    console.log("WebSocket: close");

    // [E7-D5-T1]: Remove client from the workspace session
    workspace.connections.delete(socket);

    // [E7-D3-T1]: Broadcast updated participant list
    broadcastParticipants();
  });

  socket.on("error", (error) => {
    console.error("WebSocket: error", error);
  });
});
