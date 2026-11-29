import { createContext, useContext, useState, useEffect, useRef } from "react";
import type { ReactNode } from "react";

// [E7-D6-T1]: Import shared message protocol
import type { ClientMessage, ServerMessage } from "../../shared/protocol";

// [E7-D8-T1]: Define possible connection states
type ConnectionState = "Live" | "Disconnected" | "Reconnecting…";

type BookmarkContextValue = {
  bookmarkIds: string[];
  toggleBookmark: (evidenceId: string) => void;
  status: ConnectionState;
  displayName: string;
  participants: string[];
};

export const BookmarkContext = createContext<BookmarkContextValue | undefined>(
  undefined,
);

type BookmarkProviderProps = {
  children: ReactNode;
};

export function BookmarkProvider({ children }: BookmarkProviderProps) {
  // [E7-D6-T1]: Store server-provided bookmarks
  const [bookmarkIds, setBookmarkIds] = useState<string[]>([]);

  // [E7-D8-T1]: Track the current connection state
  const [status, setStatus] = useState<ConnectionState>("Disconnected");
  const [displayName, setDisplayName] = useState("");
  const [participants, setParticipants] = useState<string[]>([]);

  // [E7-D6-T1]: Keep a reference to the WebSocket connection
  const socketRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    // [E7-D8-T1]: Track whether a reconnect was already attempted
    let reconnectAttempted = false;

    // [E7-D8-T1]: Store the reconnect timer
    let reconnectTimer: ReturnType<typeof setTimeout> | undefined;

    // [E7-D8-T1]: Create a reusable connection function
    function connect() {
      const socket = new WebSocket("ws://127.0.0.1:3001");

      socketRef.current = socket;

      socket.onopen = () => {
        setStatus("Live");

        // [E7-D8-T1]: Allow another attempt after a future connection loss
        reconnectAttempted = false;

        // [E7-D8-T1]: Request the latest workspace state
        const message: ClientMessage = {
          type: "request-state",
        };

        socket.send(JSON.stringify(message));
      };

      socket.onmessage = (event) => {
        const message: ServerMessage = JSON.parse(event.data);

        // [E7-D9-T1]: Handle server validation errors
        if (message.type === "error") {
          console.error(message.message);
          return;
        }

        console.log("WebSocket: message", message);

        if (message.type === "welcome") {
          setDisplayName(message.name);
        }

        if (message.type === "presence-updated") {
          setParticipants(message.names);
        }

        // [E7-D7-T1]: Use the latest server state as the source of truth
        if (
          message.type === "workspace-state" ||
          message.type === "bookmarks-updated"
        ) {
          setBookmarkIds(message.bookmarks);
        }
      };

      socket.onclose = () => {
        setDisplayName("");
        setParticipants([]);

        // [E7-D8-T1]: Attempt one automatic reconnect
        if (!reconnectAttempted) {
          reconnectAttempted = true;
          setStatus("Reconnecting…");

          reconnectTimer = setTimeout(() => {
            connect();
          }, 2000);
        } else {
          setStatus("Disconnected");
        }
      };

      // [E7-D8-T1]: Log errors and let onclose handle reconnecting
      socket.onerror = (error) => {
        console.error("WebSocket error", error);
      };
    }

    // [E7-D8-T1]: Establish the initial connection
    connect();

    return () => {
      // [E7-D8-T1]: Cancel any pending reconnect
      clearTimeout(reconnectTimer);

      const socket = socketRef.current;

      if (socket) {
        socket.onopen = null;
        socket.onmessage = null;
        socket.onclose = null;
        socket.onerror = null;

        socket.close();
      }

      socketRef.current = null;
    };
  }, []);

  // [E7-D6-T1]: Request a bookmark toggle from the server
  function toggleBookmark(evidenceId: string) {
    const socket = socketRef.current;

    // [E7-D8-T1]: Prevent bookmark changes while disconnected
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      return;
    }

    const message: ClientMessage = {
      type: "toggle-bookmark",
      evidenceId,
    };

    socket.send(JSON.stringify(message));
  }

  return (
    <BookmarkContext.Provider
      value={{
        bookmarkIds,
        toggleBookmark,
        status,
        displayName,
        participants,
      }}
    >
      {children}
    </BookmarkContext.Provider>
  );
}

export function useBookmarks() {
  const context = useContext(BookmarkContext);

  if (context === undefined) {
    throw new Error("useBookmarks must be used inside a BookmarkProvider");
  }

  return context;
}
