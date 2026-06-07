import { LogOut, Sparkles } from "lucide-react";
import { useAuth } from "./context/AuthContext";
import { AuthPage } from "./pages/AuthPage";
import { PracticePage } from "./pages/PracticePage";

export function App() {
  const { isAuthenticated, user, logout } = useAuth();

  if (!isAuthenticated) {
    return <AuthPage />;
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark"><Sparkles size={20} /></span>
          <div>
            <strong>Odyssey Learn</strong>
            <small>AI study practice</small>
          </div>
        </div>
        <div className="topbar-actions">
          <span>{user?.name}</span>
          <button className="icon-button" title="Log out" onClick={logout}>
            <LogOut size={18} />
          </button>
        </div>
      </header>
      <PracticePage />
    </div>
  );
}
