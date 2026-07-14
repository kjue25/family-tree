import { useState, useEffect } from "react";
import { Routes, Route, NavLink } from "react-router-dom";
import { supabase } from "./lib/supabase.js";
import TreePage from "./pages/TreePage.jsx";
import PersonPage from "./pages/PersonPage.jsx";
import AddPersonPage from "./pages/AddPersonPage.jsx";
import EditPersonPage from "./pages/EditPersonPage.jsx";
import LoginGate from "./components/LoginGate.jsx";

// PHASE 3: nothing renders (and nothing loads) without a session. The
// database enforces this independently via RLS — the gate here is UX;
// the policies are the lock.
//
// State remains a local mirror of the database: every mutation writes to
// the DB first, and only updates the mirror once the write succeeds.

function App() {
  const [session, setSession] = useState(undefined); // undefined = still checking
  const [people, setPeople] = useState([]);
  const [relationships, setRelationships] = useState([]);
  const [media, setMedia] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | ready | error

  // Track the auth session: read the persisted one (supabase-js keeps it
  // in localStorage, so reloads stay logged in), then subscribe to changes
  // (login, logout, token refresh). The cleanup function unsubscribes —
  // returned from useEffect, run when the component unmounts.
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange(
      (_event, newSession) => setSession(newSession)
    );
    return () => sub.subscription.unsubscribe();
  }, []);

  // Fetch the family — but only once logged in, and keyed on WHO is logged
  // in rather than on the session object itself. Supabase mints a fresh
  // session object on every token refresh (e.g. returning to the tab);
  // depending on `session` directly would refetch on each one, flip status
  // to "loading", and unmount the whole tree — destroying any in-progress
  // form state. The user id only changes on actual login/logout.
  const userId = session?.user?.id ?? null;

  useEffect(() => {
    if (!userId) return;
    async function load() {
      setStatus("loading");
      const [p, r, m] = await Promise.all([
        supabase.from("people").select("*").order("name"),
        supabase.from("relationships").select("*"),
        supabase.from("media").select("*").order("created_at"),
      ]);
      if (p.error || r.error || m.error) {
        console.error("Supabase load failed:", p.error ?? r.error ?? m.error);
        setStatus("error");
        return;
      }
      setPeople(p.data);
      setRelationships(r.data);
      setMedia(m.data);
      setStatus("ready");
    }
    load();
  }, [userId]);

  async function addPerson(person, newRelationships) {
    const { data: insertedPerson, error } = await supabase
      .from("people")
      .insert(person)
      .select()
      .single();
    if (error) throw error;

    let insertedRels = [];
    if (newRelationships.length > 0) {
      const { data, error: relError } = await supabase
        .from("relationships")
        .insert(newRelationships)
        .select();
      if (relError) throw relError;
      insertedRels = data;
    }

    setPeople([...people, insertedPerson]);
    setRelationships([...relationships, ...insertedRels]);
  }

  async function updatePerson(updated) {
    const { data, error } = await supabase
      .from("people")
      .update(updated)
      .eq("id", updated.id)
      .select()
      .single();
    if (error) throw error;
    setPeople(people.map((p) => (p.id === data.id ? data : p)));
  }

  async function addRelationship(rel) {
    const { data, error } = await supabase
      .from("relationships")
      .insert(rel)
      .select()
      .single();
    if (error) throw error;
    setRelationships([...relationships, data]);
  }

  async function removeRelationship(relId) {
    const { error } = await supabase
      .from("relationships")
      .delete()
      .eq("id", relId);
    if (error) throw error;
    setRelationships(relationships.filter((r) => r.id !== relId));
  }

  // Deleting a person: storage files first (SQL cascades clean up their
  // relationships and media ROWS automatically, but storage is a separate
  // system — files must be removed explicitly or they'd be orphaned),
  // then the person row, then the local mirror.
  async function removePerson(personId) {
    const paths = media
      .filter((m) => m.person_id === personId)
      .map((m) => m.storage_path);
    if (paths.length > 0) {
      const { error: storageError } = await supabase.storage
        .from("media")
        .remove(paths);
      if (storageError) throw storageError;
    }

    const { error } = await supabase.from("people").delete().eq("id", personId);
    if (error) throw error;

    setPeople(people.filter((p) => p.id !== personId));
    setRelationships(
      relationships.filter((r) => r.a !== personId && r.b !== personId)
    );
    setMedia(media.filter((m) => m.person_id !== personId));
  }

  // Media uploads are a two-step write: the FILE goes to storage, then the
  // catalog ROW goes to the media table. Same DB-first discipline: state
  // updates only after both succeed.
  async function addMedia(personId, kind, file, title) {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `${personId}/${kind}/${crypto.randomUUID()}-${safeName}`;

    const { error: uploadError } = await supabase.storage
      .from("media")
      .upload(path, file);
    if (uploadError) throw uploadError;

    const { data, error } = await supabase
      .from("media")
      .insert({
        person_id: personId,
        kind,
        storage_path: path,
        title: title || null,
      })
      .select()
      .single();
    if (error) throw error;

    setMedia([...media, data]);
  }

  async function removeMedia(item) {
    const { error: storageError } = await supabase.storage
      .from("media")
      .remove([item.storage_path]);
    if (storageError) throw storageError;

    const { error } = await supabase.from("media").delete().eq("id", item.id);
    if (error) throw error;

    setMedia(media.filter((m) => m.id !== item.id));
  }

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
          Check your .env values and that schema.sql has been run — details are
          in the browser console. (Supabase free projects also pause after a
          week idle; wake them from the dashboard.)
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
            <EditPersonPage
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
