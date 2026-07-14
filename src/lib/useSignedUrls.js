import { useState, useEffect } from "react";
import { supabase } from "./supabase.js";

// Your first CUSTOM HOOK — a function starting with `use` that calls other
// hooks. It bundles a reusable piece of stateful behavior: "given storage
// paths, get me displayable URLs." Both the photo gallery and the audio
// list need this; neither has to know how it works.
//
// Files in the private bucket have no public URL. A signed URL is a
// temporary pass: the storage server mints a link that works for a limited
// time (an hour here). Only logged-in sessions can mint them — that's the
// storage RLS doing its job.

export function useSignedUrls(paths) {
  const [urls, setUrls] = useState({});

  // Dependency note: `paths` is a fresh array each render, and useEffect
  // compares dependencies by identity — a fresh array always looks "new"
  // and would re-run this effect every render. Joining to a string gives
  // a dependency that only changes when the CONTENTS change.
  const key = paths.join("|");

  useEffect(() => {
    if (paths.length === 0) {
      setUrls({});
      return;
    }
    supabase.storage
      .from("media")
      .createSignedUrls(paths, 3600)
      .then(({ data, error }) => {
        if (error) {
          console.error("Signing URLs failed:", error);
          return;
        }
        const map = {};
        data.forEach((item, i) => {
          if (item.signedUrl) map[paths[i]] = item.signedUrl;
        });
        setUrls(map);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return urls; // { storage_path: signedUrl }
}
