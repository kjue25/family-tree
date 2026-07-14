import { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import MediaUploader from "../components/MediaUploader.jsx";

// Edit an existing person: biographical fields, plus managing their
// connections (add or remove relationships) without leaving the page.
// Field edits apply on Save; connection changes apply immediately.

function describeRelationship(rel, personId, people) {
  const otherId = rel.a === personId ? rel.b : rel.a;
  const other = people.find((p) => p.id === otherId);
  const name = other ? other.name : "(unknown)";
  if (rel.type === "spouse") return `spouse of ${name}`;
  return rel.a === personId ? `parent of ${name}` : `child of ${name}`;
}

function EditPersonPage({
  people,
  relationships,
  media,
  onSave,
  onAddRelationship,
  onRemoveRelationship,
  onAddMedia,
  onRemoveMedia,
}) {
  const { id } = useParams();
  const navigate = useNavigate();
  const person = people.find((p) => p.id === id);

  // useState initializers run only on first render, so the form starts
  // prefilled with the person's current values and edits live in state
  // until Save. (?? "" because optional fields may be absent.)
  const [name, setName] = useState(person?.name ?? "");
  const [born, setBorn] = useState(person?.born ?? "");
  const [died, setDied] = useState(person?.died ?? "");
  const [birthplace, setBirthplace] = useState(person?.birthplace ?? "");
  const [bio, setBio] = useState(person?.bio ?? "");
  const [relType, setRelType] = useState("");
  const [relPersonId, setRelPersonId] = useState("");

  if (!person) {
    return (
      <main className="page">
        <h2>Person not found</h2>
        <Link to="/">Back to the tree</Link>
      </main>
    );
  }

  // This person's relationships. Rows now come from the database, which
  // gives every relationship a real id — removal targets that.
  const myRelationships = relationships.filter(
    (rel) => rel.a === id || rel.b === id
  );

  const otherPeople = people.filter((p) => p.id !== id);

  async function handleSave(e) {
    e.preventDefault();
    try {
      // Spread syntax: copy every existing field of person, then overwrite
      // the edited ones (null = explicitly cleared, so the DB clears too).
      await onSave({
        ...person,
        name: name.trim(),
        born: born || null,
        died: died || null,
        birthplace: birthplace.trim() || null,
        bio: bio.trim() || null,
      });
      navigate(`/person/${id}`);
    } catch (err) {
      alert(`Couldn't save: ${err.message}`);
    }
  }

  async function handleAddRelationship() {
    if (!relType || !relPersonId) return; // both placeholders must be replaced
    try {
      if (relType === "childOf")
        await onAddRelationship({ a: relPersonId, b: id, type: "parent" });
      if (relType === "parentOf")
        await onAddRelationship({ a: id, b: relPersonId, type: "parent" });
      if (relType === "spouseOf")
        await onAddRelationship({ a: id, b: relPersonId, type: "spouse" });
      setRelType("");
      setRelPersonId("");
    } catch (err) {
      alert(`Couldn't add connection: ${err.message}`);
    }
  }

  const myMedia = media.filter((m) => m.person_id === id);

  return (
    <main className="page">
      <div className="pageHeaderRow">
        <h2>Edit {person.name}</h2>
        <Link to={`/person/${id}`} className="cancelLink">
          Done editing
        </Link>
      </div>

      <form onSubmit={handleSave} className="addForm">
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
          Date of death (leave empty if living)
          <input
            type="date"
            value={died}
            onChange={(e) => setDied(e.target.value)}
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

        <div className="formActions">
          <button type="submit" className="uploadBtn">
            Save details
          </button>
        </div>
      </form>

      <section className="connections">
        <h3>Connections</h3>

        {myRelationships.length === 0 && (
          <p className="placeholder">
            Not connected to anyone yet — this person floats beside the tree
            until you add a connection below.
          </p>
        )}

        <ul className="relList">
          {myRelationships.map((rel) => (
            <li key={rel.id} className="relRow">
              <span>{describeRelationship(rel, id, people)}</span>
              <button
                type="button"
                className="removeBtn"
                onClick={() =>
                  onRemoveRelationship(rel.id).catch((err) =>
                    alert(`Couldn't remove: ${err.message}`)
                  )
                }
              >
                Remove
              </button>
            </li>
          ))}
        </ul>

        <div className="addRelBlock">
          <h4>Add a connection</h4>
          <div className="addRelSelects">
            <select
              value={relType}
              onChange={(e) => setRelType(e.target.value)}
              className={relType === "" ? "placeholderShown" : ""}
            >
              <option value="" disabled>
                choose relationship
              </option>
              <option value="childOf">child of…</option>
              <option value="parentOf">parent of…</option>
              <option value="spouseOf">spouse of…</option>
            </select>
            <select
              value={relPersonId}
              onChange={(e) => setRelPersonId(e.target.value)}
              className={relPersonId === "" ? "placeholderShown" : ""}
            >
              <option value="" disabled>
                choose someone
              </option>
              {otherPeople.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            className="uploadBtn"
            onClick={handleAddRelationship}
          >
            Add connection
          </button>
        </div>
      </section>

      <MediaUploader
        personId={id}
        kind="photo"
        label="Photos"
        accept="image/*"
        items={myMedia.filter((m) => m.kind === "photo")}
        onAddMedia={onAddMedia}
        onRemoveMedia={onRemoveMedia}
      />

      <MediaUploader
        personId={id}
        kind="audio"
        label="Interview recordings"
        accept="audio/*"
        items={myMedia.filter((m) => m.kind === "audio")}
        onAddMedia={onAddMedia}
        onRemoveMedia={onRemoveMedia}
      />
    </main>
  );
}

export default EditPersonPage;
