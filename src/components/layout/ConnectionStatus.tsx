import { useEffect, useState } from "react";

export function ConnectionStatus() {
  // [E7-D2-T1]: Store current connection status
  const [status, setStatus] = useState("Connecting");

  useEffect(() => {
    // [E7-D2-T1]: Connect to WebSocket server
    const socket = new WebSocket("ws://127.0.0.1:3001");

    // [E7-D2-T1]: Send message after connection opens
    socket.onopen = () => {
      console.log("WebSocket: open");
      setStatus("Connected");

      socket.send("Hello Server");
    };

    // [E7-D2-T1]: Receive server response
    socket.onmessage = (event) => {
      console.log("WebSocket: message", event.data);
    };

    // [E7-D2-T1]: Handle closed connection
    socket.onclose = () => {
      console.log("WebSocket: close");
      setStatus("Disconnected");
    };

    // [E7-D2-T1]: Handle connection errors
    socket.onerror = (error) => {
      console.error("WebSocket: error", error);
      setStatus("Error");
    };

    // [E7-D2-T1]: Close connection when component unmounts
    return () => {
      socket.close();
    };
  }, []);

  return <p>WebSocket: {status}</p>;
}
