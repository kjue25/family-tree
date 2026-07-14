import { useState } from "react";
import { useNavigate } from "react-router-dom";

// Controlled form for adding a person, plus (optionally) one relationship
// connecting them to someone already in the tree. More relationships can
// be modeled later; one connection is enough to place someone.

function AddPersonPage({ people, onAdd }) {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [born, setBorn] = useState("");
  const [birthplace, setBirthplace] = useState("");
  const [bio, setBio] = useState("");
  const [relType, setRelType] = useState("none");
  const [relPersonId, setRelPersonId] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();

    // null (not undefined) for empty optional fields: the database needs an
    // explicit "no value" so cleared fields actually clear.
    const person = {
      id: crypto.randomUUID(),
      name: name.trim(),
      born: born || null,
      birthplace: birthplace.trim() || null,
      bio: bio.trim() || null,
    };

    const rels = [];
    if (relType !== "none" && relPersonId) {
      if (relType === "childOf")
        rels.push({ a: relPersonId, b: person.id, type: "parent" });
      if (relType === "parentOf")
        rels.push({ a: person.id, b: relPersonId, type: "parent" });
      if (relType === "spouseOf")
        rels.push({ a: person.id, b: relPersonId, type: "spouse" });
    }

    try {
      await onAdd(person, rels);
      // Land on the EDIT page, where photos, recordings, and further
      // connections are immediately addable — "create, then enrich."
      navigate(`/person/${person.id}/edit`);
    } catch (err) {
      alert(`Couldn't save: ${err.message}`);
    }
  }

  return (
    <main className="page">
      <h2>Add a person</h2>

      <form onSubmit={handleSubmit} className="addForm">
        <label>
          Name (required)
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </label>

        <label>
          Date of birth
          <input
            type="date"
            value={born}
            onChange={(e) => setBorn(e.target.value)}
          />
        </label>

        <label>
          Birthplace
          <input
            value={birthplace}
            onChange={(e) => setBirthplace(e.target.value)}
          />
        </label>

        <label>
          Short bio
          <textarea
            rows={4}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
          />
        </label>

        <fieldset>
          <legend>Connect to the tree</legend>
          <label>
            This person is…
            <select
              value={relType}
              onChange={(e) => setRelType(e.target.value)}
            >
              <option value="none">not connected yet</option>
              <option value="childOf">a child of…</option>
              <option value="parentOf">a parent of…</option>
              <option value="spouseOf">a spouse of…</option>
            </select>
          </label>

          {relType !== "none" && (
            <label>
              …this existing person:
              <select
                value={relPersonId}
                onChange={(e) => setRelPersonId(e.target.value)}
                required
              >
                <option value="">choose someone</option>
                {people.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </fieldset>

        <button type="submit">Add to tree</button>
        <p className="placeholder">
          Photos and recordings can be added on the next screen.
        </p>
      </form>
    </main>
  );
}

export default AddPersonPage;
