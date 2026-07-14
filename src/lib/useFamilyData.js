import { useState, useEffect } from "react";
import { supabase } from "./supabase.js";

// THE DATA LAYER: every read and write of family data lives in this hook.
// App calls it once and passes the results down; no other file talks to
// the people/relationships/media tables.
//
// State is a local mirror of the database: every mutation writes to the
// DB first and only updates the mirror once the write succeeds — the
// screen never shows something the database refused.

export function useFamilyData(userId) {
  const [people, setPeople] = useState([]);
  const [relationships, setRelationships] = useState([]);
  const [media, setMedia] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [reloadToken, setReloadToken] = useState(0);

  // Fetch everything once logged in. Keyed on the user id (a string, not
  // the session object) so token refreshes don't re-trigger it, and on
  // reloadToken so retry() can re-run it after an error.
  useEffect(() => {
    if (!userId) return;
    async function load() {
      setStatus("loading");
      const [p, r, m] = await Promise.all([
        supabase.from("people").select("*").order("name"),
        supabase.from("relationships").select("*"),
        supabase.from("media").select("*").order("created_at"),
      ]);
      if (p.error || r.error || m.error) {
        console.error("Supabase load failed:", p.error ?? r.error ?? m.error);
        setStatus("error");
        return;
      }
      setPeople(p.data);
      setRelationships(r.data);
      setMedia(m.data);
      setStatus("ready");
    }
    load();
  }, [userId, reloadToken]);

  function retry() {
    setReloadToken((t) => t + 1);
  }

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

  // NOTE: whole-row update — if two people edit the same person at once,
  // last save wins silently. Fine at family scale; if that ever bites
  // (most likely via Phase 5 stories), the fixes are: update only the
  // changed columns, or promote stories from jsonb to their own table
  // like media, where concurrent adds can't clobber each other.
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

  // Deleting a person: storage files first (SQL cascades clean up their
  // relationship and media ROWS automatically, but storage is a separate
  // system — files must be removed explicitly or they'd be orphaned),
  // then the person row, then the local mirror.
  async function removePerson(personId) {
    const paths = media
      .filter((m) => m.person_id === personId)
      .map((m) => m.storage_path);
    if (paths.length > 0) {
      const { error: storageError } = await supabase.storage
        .from("media")
        .remove(paths);
      if (storageError) throw storageError;
    }

    const { error } = await supabase.from("people").delete().eq("id", personId);
    if (error) throw error;

    setPeople(people.filter((p) => p.id !== personId));
    setRelationships(
      relationships.filter((r) => r.a !== personId && r.b !== personId)
    );
    setMedia(media.filter((m) => m.person_id !== personId));
  }

  // Media uploads are a two-step write: the FILE goes to storage, then
  // the catalog ROW goes to the media table.
  async function addMedia(personId, kind, file, title) {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `${personId}/${kind}/${crypto.randomUUID()}-${safeName}`;

    const { error: uploadError } = await supabase.storage
      .from("media")
      .upload(path, file);
    if (uploadError) throw uploadError;

    const { data, error } = await supabase
      .from("media")
      .insert({
        person_id: personId,
        kind,
        storage_path: path,
        title: title || null,
      })
      .select()
      .single();
    if (error) throw error;

    setMedia([...media, data]);
  }

  async function removeMedia(item) {
    const { error: storageError } = await supabase.storage
      .from("media")
      .remove([item.storage_path]);
    if (storageError) throw storageError;

    const { error } = await supabase.from("media").delete().eq("id", item.id);
    if (error) throw error;

    setMedia(media.filter((m) => m.id !== item.id));
  }

  return {
    status,
    retry,
    people,
    relationships,
    media,
    addPerson,
    updatePerson,
    addRelationship,
    removeRelationship,
    removePerson,
    addMedia,
    removeMedia,
  };
}
