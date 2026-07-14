import { useState, useEffect } from "react";
import { Routes, Route, NavLink } from "react-router-dom";
import { supabase } from "./lib/supabase.js";
import TreePage from "./pages/TreePage.jsx";
import PersonPage from "./pages/PersonPage.jsx";
import AddPersonPage from "./pages/AddPersonPage.jsx";
import EditPersonPage from "./pages/EditPersonPage.jsx";

// PHASE 2: the family lives in Supabase. State is a local mirror of the
// database — every mutation writes to the DB first, and only updates the
// mirror once the write succeeds (so the screen never shows something
// the database refused).

function App() {
  const [people, setPeople] = useState([]);
  const [relationships, setRelationships] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | ready | error

  // useEffect with [] = run once after the first render: fetch everything.
  useEffect(() => {
    async function load() {
      const [p, r] = await Promise.all([
        supabase.from("people").select("*").order("name"),
        supabase.from("relationships").select("*"),
      ]);
      if (p.error || r.error) {
        console.error("Supabase load failed:", p.error ?? r.error);
        setStatus("error");
        return;
      }
      setPeople(p.data);
      setRelationships(r.data);
      setStatus("ready");
    }
    load();
  }, []);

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
        </nav>
      </header>
      <Routes>
        <Route
          path="/"
          element={<TreePage people={people} relationships={relationships} />}
        />
        <Route
          path="/person/:id"
          element={<PersonPage people={people} relationships={relationships} />}
        />
        <Route
          path="/person/:id/edit"
          element={
            <EditPersonPage
              people={people}
              relationships={relationships}
              onSave={updatePerson}
              onAddRelationship={addRelationship}
              onRemoveRelationship={removeRelationship}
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
