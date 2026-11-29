import { createContext, useContext, useState, useEffect, useRef } from "react";
import type { ReactNode } from "react";

// [E7-D6-T1]: Import shared message protocol
import type { ClientMessage, ServerMessage } from "../../shared/protocol";

type BookmarkContextValue = {
  bookmarkIds: string[];
  toggleBookmark: (evidenceId: string) => void;
  status: string;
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

  const [status, setStatus] = useState("Connecting");
  const [displayName, setDisplayName] = useState("");
  const [participants, setParticipants] = useState<string[]>([]);

  // [E7-D6-T1]: Keep a reference to the WebSocket connection
  const socketRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    // [E7-D6-T1]: Create a shared WebSocket connection
    const socket = new WebSocket("ws://127.0.0.1:3001");

    socketRef.current = socket;

    socket.onopen = () => {
      setStatus("Connected");
    };

    socket.onmessage = (event) => {
      const message: ServerMessage = JSON.parse(event.data);

      console.log("WebSocket: message", message);

      if (message.type === "welcome") {
        setDisplayName(message.name);
      }

      if (message.type === "presence-updated") {
        setParticipants(message.names);
      }

      // [E7-D6-T1]: Synchronize bookmarks with the server state
      // [E7-D7-T1]: Use the latest server state as the source of truth
      if (
        message.type === "workspace-state" ||
        message.type === "bookmarks-updated"
      ) {
        setBookmarkIds(message.bookmarks);
      }
    };

    socket.onclose = () => {
      setStatus("Disconnected");
      setDisplayName("");
      setParticipants([]);
    };

    socket.onerror = () => {
      setStatus("Error");
    };

    return () => {
      // [E7-D6-T1]: Clean up the WebSocket connection
      socket.onopen = null;
      socket.onmessage = null;
      socket.onclose = null;
      socket.onerror = null;

      socket.close();
      socketRef.current = null;
    };
  }, []);

  // [E7-D6-T1]: Request a bookmark toggle from the server
  function toggleBookmark(evidenceId: string) {
    const socket = socketRef.current;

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
