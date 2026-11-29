import { useEffect, useState } from "react";
// [E7-D4-T1]: Import shared server message protocol
import type { ServerMessage } from "../../../shared/protocol";

export function ConnectionStatus() {
  const [status, setStatus] = useState("Connecting");

  // [E7-D3-T1]: Store own display name
  const [displayName, setDisplayName] = useState("");

  // [E7-D3-T1]: Store connected participants
  const [participants, setParticipants] = useState<string[]>([]);

  useEffect(() => {
    const socket = new WebSocket("ws://127.0.0.1:3001");

    socket.onopen = () => {
      console.log("WebSocket: open");
      setStatus("Connected");
    };

    // [E7-D4-T1]: Handle typed server messages
    socket.onmessage = (event) => {
      const message: ServerMessage = JSON.parse(event.data);

      console.log("WebSocket: message", message);

      if (message.type === "welcome") {
        setDisplayName(message.name);
      }

      if (message.type === "presence-updated") {
        setParticipants(message.names);
      }
    };

    socket.onclose = () => {
      console.log("WebSocket: close");
      setStatus("Disconnected");

      // [E7-D3-T1]: Clear presence data on disconnect
      setDisplayName("");
      setParticipants([]);
    };

    socket.onerror = (error) => {
      console.error("WebSocket: error", error);
      setStatus("Error");
    };

    return () => {
      socket.close();
    };
  }, []);

  return (
    <div>
      <p>WebSocket: {status}</p>

      {/* [E7-D3-T1]: Display own identity */}
      <p>You: {displayName || "Not connected"}</p>

      {/* [E7-D3-T1]: Display connected participants */}
      <h3>Online investigators ({participants.length})</h3>

      <ul>
        {participants.map((name) => (
          <li key={name}>
            {name}
            {name === displayName ? " (You)" : ""}
          </li>
        ))}
      </ul>
    </div>
  );
}
