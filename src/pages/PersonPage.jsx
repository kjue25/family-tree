import { useParams, useNavigate, Link } from "react-router-dom";
import { relativesOf, siblingsOf } from "../lib/graph.js";
import PhotoGallery from "../components/PhotoGallery.jsx";
import AudioList from "../components/AudioList.jsx";

// The dynamic route: /person/:id — useParams reads the :id segment.

function formatDate(dateString) {
  if (!dateString) return null;
  return new Date(dateString + "T00:00:00").toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function RelativeList({ label, ids, people }) {
  if (ids.length === 0) return null;
  return (
    <div className="relativeGroup">
      <h3>{label}</h3>
      <ul>
        {ids.map((id) => {
          const person = people.find((p) => p.id === id);
          return (
            <li key={id}>
              <Link to={`/person/${id}`}>{person ? person.name : id}</Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function PersonPage({ people, relationships, media, onRemovePerson }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const person = people.find((p) => p.id === id);

  async function handleDelete() {
    const sure = confirm(
      `Delete ${person.name} permanently?\n\nThis removes their photos, ` +
        `recordings, connections, and page. It cannot be undone.`
    );
    if (!sure) return;
    try {
      await onRemovePerson(id);
      navigate("/");
    } catch (err) {
      alert(`Couldn't delete: ${err.message}`);
    }
  }

  if (!person) {
    return (
      <main className="page">
        <h2>Person not found</h2>
        <Link to="/">Back to the tree</Link>
      </main>
    );
  }

  const { parents, children, spouses } = relativesOf(id, relationships);
  const { full, half, step } = siblingsOf(id, relationships);

  const photos = media.filter((m) => m.person_id === id && m.kind === "photo");
  const recordings = media.filter(
    (m) => m.person_id === id && m.kind === "audio"
  );

  return (
    <main className="page">
      <div className="pageHeaderRow">
        <h2>{person.name}</h2>
        <Link to={`/person/${id}/edit`} className="editLink">
          Edit
        </Link>
      </div>

      <dl className="bioList">
        {person.born && (
          <>
            <dt>Born</dt>
            <dd>{formatDate(person.born)}</dd>
          </>
        )}
        {person.died && (
          <>
            <dt>Died</dt>
            <dd>{formatDate(person.died)}</dd>
          </>
        )}
        {person.birthplace && (
          <>
            <dt>Birthplace</dt>
            <dd>{person.birthplace}</dd>
          </>
        )}
      </dl>

      {person.bio && <p className="bio">{person.bio}</p>}

      <section className="relatives">
        <RelativeList label="Parents" ids={parents} people={people} />
        <RelativeList label="Spouse" ids={spouses} people={people} />
        <RelativeList label="Siblings" ids={full} people={people} />
        <RelativeList label="Half-siblings" ids={half} people={people} />
        <RelativeList label="Step-siblings" ids={step} people={people} />
        <RelativeList label="Children" ids={children} people={people} />
      </section>

      <section>
        <h3>Photos</h3>
        {photos.length > 0 ? (
          <PhotoGallery photos={photos} />
        ) : (
          <p className="placeholder">No photos yet — add some via Edit.</p>
        )}
      </section>

      <section>
        <h3>Interviews</h3>
        {recordings.length > 0 ? (
          <AudioList recordings={recordings} />
        ) : (
          <p className="placeholder">No recordings yet — add some via Edit.</p>
        )}
      </section>

      {person.stories && person.stories.length > 0 && (
        <section>
          <h3>Stories</h3>
          {person.stories.map((story) => (
            <article key={story.title} className="story">
              <h4>{story.title}</h4>
              <p>{story.text}</p>
            </article>
          ))}
        </section>
      )}

      <p>
        <Link to="/">← Back to the tree</Link>
      </p>

      <section className="dangerZone">
        <button type="button" className="removeBtn" onClick={handleDelete}>
          Delete person
        </button>
      </section>
    </main>
  );
}

export default PersonPage;
