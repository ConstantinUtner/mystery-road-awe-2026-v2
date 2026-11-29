import express from "express";
import type { Request, Response, NextFunction } from "express";
// [E7-D2-T1]: Import WebSocket server library
import { WebSocket, WebSocketServer } from "ws";
// [E7-D4-T1]: Import shared message protocol
import type { ClientMessage, ServerMessage } from "./shared/protocol";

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

// [E7-D3-T1]: Store connected clients and their display names
const participants = new Map<WebSocket, string>();

// [E7-D3-T1]: Generate a unique random display name
function generateDisplayName(): string {
  let displayName: string;

  do {
    const number = Math.floor(Math.random() * 10000);
    displayName = `Investigator-${number}`;
  } while ([...participants.values()].includes(displayName));

  return displayName;
}

// [E7-D4-T1]: Broadcast typed presence message
function broadcastParticipants() {
  const message: ServerMessage = {
    type: "presence-updated",
    names: [...participants.values()],
  };

  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(message));
    }
  }
}

wss.on("connection", (socket) => {
  console.log("WebSocket: open");

  // [E7-D3-T1]: Assign and store a display name
  const displayName = generateDisplayName();
  participants.set(socket, displayName);

  // [E7-D4-T1]: Send typed welcome message
  const welcomeMessage: ServerMessage = {
    type: "welcome",
    name: displayName,
  };

  socket.send(JSON.stringify(welcomeMessage));

  // [E7-D3-T1]: Update all connected clients
  broadcastParticipants();

  // [E7-D4-T1]: Receive typed client messages
  socket.on("message", (rawMessage) => {
    try {
      const message: ClientMessage = JSON.parse(rawMessage.toString());

      console.log("WebSocket: message", message);
    } catch {
      console.error("Invalid JSON message");
    }
  });

  socket.on("close", () => {
    console.log("WebSocket: close");

    // [E7-D3-T1]: Remove disconnected client
    participants.delete(socket);

    // [E7-D3-T1]: Broadcast updated participant list
    broadcastParticipants();
  });

  socket.on("error", (error) => {
    console.error("WebSocket: error", error);
  });
});
