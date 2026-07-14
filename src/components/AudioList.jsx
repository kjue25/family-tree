import { useSignedUrls } from "../lib/useSignedUrls.js";

function AudioList({ recordings }) {
  const urls = useSignedUrls(recordings.map((r) => r.storage_path));

  return (
    <ul className="audioList">
      {recordings.map((rec) => (
        <li key={rec.id} className="audioItem">
          <div className="audioTitle">{rec.title ?? "Recording"}</div>
          {urls[rec.storage_path] ? (
            <audio controls preload="none" src={urls[rec.storage_path]} />
          ) : (
            <p className="placeholder">Loading…</p>
          )}
        </li>
      ))}
    </ul>
  );
}

export default AudioList;
