import { useEffect, useState } from "react";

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

    socket.onmessage = (event) => {
      console.log("WebSocket: message", event.data);

      // [E7-D3-T1]: Parse incoming JSON message
      const message = JSON.parse(event.data);

      // [E7-D3-T1]: Update own display name
      if (message.type === "identity") {
        setDisplayName(message.displayName);
      }

      // [E7-D3-T1]: Update connected participants
      if (message.type === "presence") {
        setParticipants(message.participants);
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
