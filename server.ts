import express from "express";
import type { Request, Response, NextFunction } from "express";
// [E7-D2-T1]: Import WebSocket server library
import { WebSocketServer } from "ws";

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

// [E7-D2-T1]: Handle incoming WebSocket connections
wss.on("connection", (socket) => {
  console.log("WebSocket: open");

  // [E7-D2-T1]: Receive and respond to client messages
  socket.on("message", (message) => {
    console.log("WebSocket: message", message.toString());

    socket.send("Hello Client");
  });

  // [E7-D2-T1]: Log closed connections
  socket.on("close", () => {
    console.log("WebSocket: close");
  });

  // [E7-D2-T1]: Log connection errors
  socket.on("error", (error) => {
    console.error("WebSocket: error", error);
  });
});
