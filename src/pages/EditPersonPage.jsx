import { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import ConnectionsEditor from "../components/ConnectionsEditor.jsx";
import MediaUploader from "../components/MediaUploader.jsx";

// The edit page is a table of contents: details form, then self-contained
// section components (connections, photos, recordings — stories to come in
// Phase 5). Field edits apply on Save; section changes apply immediately.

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
  // NOTE: this also means the component must be remounted if the :id ever
  // changes while it's on screen — App's route wrapper handles that with
  // a key={id}.
  const [name, setName] = useState(person?.name ?? "");
  const [born, setBorn] = useState(person?.born ?? "");
  const [died, setDied] = useState(person?.died ?? "");
  const [birthplace, setBirthplace] = useState(person?.birthplace ?? "");
  const [bio, setBio] = useState(person?.bio ?? "");

  if (!person) {
    return (
      <main className="page">
        <h2>Person not found</h2>
        <Link to="/">Back to the tree</Link>
      </main>
    );
  }

  const myMedia = media.filter((m) => m.person_id === id);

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

      <ConnectionsEditor
        personId={id}
        people={people}
        relationships={relationships}
        onAddRelationship={onAddRelationship}
        onRemoveRelationship={onRemoveRelationship}
      />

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
