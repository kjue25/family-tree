import { useState, useEffect } from "react";

// Upload manager for one kind of media, with a STAGING step:
// choosing a file only holds it in local state — with a preview and an
// editable caption — and nothing reaches storage until the explicit
// Upload click. Cancel discards the staged file. The edit page renders
// two instances (photos, recordings), each with independent state.

function formatBytes(n) {
  if (n > 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  if (n > 1024) return `${Math.round(n / 1024)} KB`;
  return `${n} B`;
}

function MediaUploader({
  personId,
  kind, // "photo" | "audio"
  label, // section heading
  accept, // file-picker filter, e.g. "image/*"
  items, // this person's media rows of this kind
  onAddMedia,
  onRemoveMedia,
}) {
  const [stagedFile, setStagedFile] = useState(null);
  const [title, setTitle] = useState("");
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);

  // An object URL is a temporary local address for a file the browser is
  // holding in memory — it lets <img>/<audio> display the file before it's
  // uploaded anywhere. They must be released when done (the effect's
  // cleanup), or the browser keeps the file in memory.
  useEffect(() => {
    if (!stagedFile) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(stagedFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [stagedFile]);

  function handleFileChosen(e) {
    setStagedFile(e.target.files[0] ?? null);
    e.target.value = ""; // reset so choosing the same file again still fires
  }

  function clearStaged() {
    setStagedFile(null);
    setTitle("");
  }

  async function handleUpload() {
    if (!stagedFile) return;
    setUploading(true);
    try {
      await onAddMedia(personId, kind, stagedFile, title.trim());
      clearStaged();
    } catch (err) {
      alert(`Upload failed: ${err.message}`);
    } finally {
      setUploading(false);
    }
  }

  return (
    <section className="connections">
      <h3>{label}</h3>

      {items.length === 0 && (
        <p className="placeholder">Nothing uploaded yet.</p>
      )}

      <ul className="relList">
        {items.map((item) => (
          <li key={item.id} className="relRow">
            <span>{item.title || item.storage_path.split("/").pop()}</span>
            <button
              type="button"
              className="removeBtn"
              onClick={() => {
                if (confirm("Delete this file permanently?")) {
                  onRemoveMedia(item).catch((err) =>
                    alert(`Couldn't delete: ${err.message}`)
                  );
                }
              }}
            >
              Delete
            </button>
          </li>
        ))}
      </ul>

      {!stagedFile ? (
        <label className="uploadBtn">
          {kind === "photo" ? "Choose photo" : "Choose recording"}
          <input type="file" accept={accept} onChange={handleFileChosen} hidden />
        </label>
      ) : (
        <div className="stagedCard">
          <div className="stagedInfo">
            <strong>{stagedFile.name}</strong>
            <span className="stagedSize">{formatBytes(stagedFile.size)}</span>
          </div>

          {kind === "photo" && previewUrl && (
            <img className="stagedPreview" src={previewUrl} alt="Preview" />
          )}
          {kind === "audio" && previewUrl && (
            <audio controls src={previewUrl} className="stagedAudio" />
          )}

          <label>
            Caption / title (optional)
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                kind === "photo"
                  ? 'e.g. "Wedding day, 1962"'
                  : 'e.g. "Interview about the farm, 2009"'
              }
            />
          </label>

          <div className="addRelRow">
            <button
              type="button"
              className="uploadBtn"
              onClick={handleUpload}
              disabled={uploading}
            >
              {uploading ? "Uploading…" : "Upload"}
            </button>
            <button
              type="button"
              className="cancelBtn"
              onClick={clearStaged}
              disabled={uploading}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

export default MediaUploader;
