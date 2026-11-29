import { useNavigate } from "react-router";
import type { PageName } from "./pageTypes";
import { AppHeader } from "../components/layout/AppHeader";
import { AppFooter } from "../components/layout/AppFooter";
import { CurrentPage } from "./CurrentPage";
import { BookmarkProvider } from "../context/BookmarkContext";

export function App() {
  const navigate = useNavigate();

  function navigateTo(page: PageName) {
    const path = page === "people" ? "/team" : `/${page}`;
    navigate(path);
  }

  return (
    // [E7-D6-T1]: Share workspace state across the entire app
    <BookmarkProvider>
      <AppHeader />

      <main className="app-main">
        <CurrentPage onNavigate={navigateTo} />
      </main>

      <AppFooter />
    </BookmarkProvider>
  );
}
