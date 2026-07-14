import { useState } from "react";

// Self-contained connections manager for one person: list their existing
// relationships (with remove), and add new ones. Sibling of MediaUploader
// in both structure and spirit — the edit page composes these sections.

function describeRelationship(rel, personId, people) {
  const otherId = rel.a === personId ? rel.b : rel.a;
  const other = people.find((p) => p.id === otherId);
  const name = other ? other.name : "(unknown)";
  if (rel.type === "spouse") return `spouse of ${name}`;
  return rel.a === personId ? `parent of ${name}` : `child of ${name}`;
}

function ConnectionsEditor({
  personId,
  people,
  relationships,
  onAddRelationship,
  onRemoveRelationship,
}) {
  const [relType, setRelType] = useState("");
  const [relPersonId, setRelPersonId] = useState("");

  const myRelationships = relationships.filter(
    (rel) => rel.a === personId || rel.b === personId
  );
  const otherPeople = people.filter((p) => p.id !== personId);

  async function handleAddRelationship() {
    if (!relType || !relPersonId) return; // both placeholders must be replaced
    try {
      if (relType === "childOf")
        await onAddRelationship({ a: relPersonId, b: personId, type: "parent" });
      if (relType === "parentOf")
        await onAddRelationship({ a: personId, b: relPersonId, type: "parent" });
      if (relType === "spouseOf")
        await onAddRelationship({ a: personId, b: relPersonId, type: "spouse" });
      setRelType("");
      setRelPersonId("");
    } catch (err) {
      alert(`Couldn't add connection: ${err.message}`);
    }
  }

  return (
    <section className="editSection">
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
            <span>{describeRelationship(rel, personId, people)}</span>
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
  );
}

export default ConnectionsEditor;
