// [E7-D6-T1]: Access shared WebSocket state
import { useBookmarks } from "../../context/BookmarkContext";

export function ConnectionStatus() {
  const { status, displayName, participants } = useBookmarks();

  return (
    <div>
      {/* [E7-D8-T1]: Display the current connection state */}
      <p role="status">WebSocket: {status}</p>

      <p>You: {displayName || "Not connected"}</p>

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
