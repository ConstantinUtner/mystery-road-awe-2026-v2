import type { Evidence, Person } from "../../data";
import { loadNotesFromStorage } from "../../storage";
import { BookmarkedEvidenceSection } from "./components/BookmarkedEvidenceSection";
import { PersonalNotesSection } from "./components/PersonalNotesSection";
import { HypothesisDraftForm } from "./components/HypothesisDraftForm";
import { useBookmarks } from "../../context/BookmarkContext";

// [E7-D3-T1]: Import connection and presence component
import { ConnectionStatus } from "../../components/layout/ConnectionStatus";

type WorkspacePageProps = {
  evidence: Evidence[];
  people: Person[];
};

export function WorkspacePage({ evidence, people }: WorkspacePageProps) {
  const { bookmarkIds } = useBookmarks();

  // [E7-D7-T1]: Derive bookmarked evidence from the server state
  const bookmarkedEvidence = evidence.filter((item) =>
    bookmarkIds.includes(item.id),
  );
  const notes = loadNotesFromStorage();
  const evidenceWithNotes = evidence.filter((item) => notes[item.id]);

  return (
    <section>
      <h2>Investigator Workspace</h2>

      {/* [E7-D3-T1]: Display identity and online participants */}
      <ConnectionStatus />

      <div className="workspace-grid">
        <BookmarkedEvidenceSection evidence={bookmarkedEvidence} />

        <PersonalNotesSection evidence={evidenceWithNotes} notes={notes} />
      </div>

      <HypothesisDraftForm people={people} evidence={evidence} />
    </section>
  );
}
