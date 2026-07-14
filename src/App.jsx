import { useState, useEffect } from "react";
import { Routes, Route, NavLink, useParams } from "react-router-dom";
import { supabase } from "./lib/supabase.js";
import { useFamilyData } from "./lib/useFamilyData.js";
import TreePage from "./pages/TreePage.jsx";
import PersonPage from "./pages/PersonPage.jsx";
import AddPersonPage from "./pages/AddPersonPage.jsx";
import EditPersonPage from "./pages/EditPersonPage.jsx";
import LoginGate from "./components/LoginGate.jsx";

// App owns three things: the auth gate (UX only — RLS is the real lock),
// the page shell, and the routes. All data access lives in useFamilyData.

// Route wrapper: keying the edit page by :id forces a remount if the id
// ever changes in place, so its form state can't carry over from another
// person. (Not reachable via today's links — insurance for future ones.)
function EditPersonRoute(props) {
  const { id } = useParams();
  return <EditPersonPage key={id} {...props} />;
}

function App() {
  const [session, setSession] = useState(undefined); // undefined = still checking

  // Track the auth session: read the persisted one (supabase-js keeps it
  // in localStorage, so reloads stay logged in), then subscribe to changes
  // (login, logout, token refresh). The cleanup function unsubscribes.
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange(
      (_event, newSession) => setSession(newSession)
    );
    return () => sub.subscription.unsubscribe();
  }, []);

  // Keyed on WHO is logged in (a stable string), not the session object,
  // which is re-minted on every token refresh — see useFamilyData.
  const userId = session?.user?.id ?? null;

  const {
    status,
    retry,
    people,
    relationships,
    media,
    addPerson,
    updatePerson,
    addRelationship,
    removeRelationship,
    removePerson,
    addMedia,
    removeMedia,
  } = useFamilyData(userId);

  // The gate: still checking → hold; no session → password screen.
  if (session === undefined) {
    return (
      <main className="page">
        <p className="placeholder">Checking access…</p>
      </main>
    );
  }

  if (!session) {
    return <LoginGate />;
  }

  if (status === "loading") {
    return (
      <main className="page">
        <p className="placeholder">Loading the family…</p>
      </main>
    );
  }

  if (status === "error") {
    return (
      <main className="page">
        <h2>Couldn't reach the database</h2>
        <p className="placeholder">
          The archive may just be waking up (it naps when nobody visits for a
          while) — trying again usually fixes it.
        </p>
        <p>
          <button type="button" className="uploadBtn" onClick={retry}>
            Try again
          </button>
        </p>
      </main>
    );
  }

  return (
    <>
      <header className="appHeader">
        <NavLink to="/" className="siteName">
          Family Tree
        </NavLink>
        <nav>
          <NavLink to="/">Tree</NavLink>
          <NavLink to="/add">Add person</NavLink>
          <button
            type="button"
            className="signOutBtn"
            onClick={() => supabase.auth.signOut()}
          >
            Sign out
          </button>
        </nav>
      </header>
      <Routes>
        <Route
          path="/"
          element={<TreePage people={people} relationships={relationships} />}
        />
        <Route
          path="/person/:id"
          element={
            <PersonPage
              people={people}
              relationships={relationships}
              media={media}
              onRemovePerson={removePerson}
            />
          }
        />
        <Route
          path="/person/:id/edit"
          element={
            <EditPersonRoute
              people={people}
              relationships={relationships}
              media={media}
              onSave={updatePerson}
              onAddRelationship={addRelationship}
              onRemoveRelationship={removeRelationship}
              onAddMedia={addMedia}
              onRemoveMedia={removeMedia}
            />
          }
        />
        <Route
          path="/add"
          element={<AddPersonPage people={people} onAdd={addPerson} />}
        />
        <Route
          path="*"
          element={
            <main className="page">
              <h2>Page not found</h2>
              <NavLink to="/">Back to the tree</NavLink>
            </main>
          }
        />
      </Routes>
    </>
  );
}

export default App;
