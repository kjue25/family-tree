import { useSignedUrls } from "../lib/useSignedUrls.js";

function PhotoGallery({ photos }) {
  const urls = useSignedUrls(photos.map((p) => p.storage_path));

  return (
    <div className="photoGrid">
      {photos.map((photo) => {
        const url = urls[photo.storage_path];
        return (
          <figure key={photo.id} className="photoItem">
            {url ? (
              <a href={url} target="_blank" rel="noreferrer">
                <img src={url} alt={photo.title ?? "Family photo"} loading="lazy" />
              </a>
            ) : (
              <div className="photoLoading" />
            )}
            {photo.title && <figcaption>{photo.title}</figcaption>}
          </figure>
        );
      })}
    </div>
  );
}

export default PhotoGallery;
