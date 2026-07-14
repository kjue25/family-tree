// Pure functions that answer questions about the family graph.
// No React in here — that separation makes these trivially testable,
// and they'll survive the move to Supabase untouched (the data shape
// stays the same; only where it comes from changes).

// Everyone one degree away from a person: parents, children, spouses.
// Derived from the relationships array on demand — never stored.
export function relativesOf(personId, relationships) {
  const parents = [];
  const children = [];
  const spouses = [];

  for (const rel of relationships) {
    if (rel.type === "parent") {
      if (rel.b === personId) parents.push(rel.a);
      if (rel.a === personId) children.push(rel.b);
    }
    if (rel.type === "spouse") {
      if (rel.a === personId) spouses.push(rel.b);
      if (rel.b === personId) spouses.push(rel.a);
    }
  }
  return { parents, children, spouses };
}

// Siblings are DERIVED from parent + spouse edges — never stored. That's
// what makes half- and step-siblings work without any new relationship
// types:
//   full sibling  = shares every known parent
//   half sibling  = shares some, but not all, known parents
//   step sibling  = shares no parent, but is the child of a parent's spouse
// Note the honest limitation of incomplete data: if two people each have
// only ONE recorded parent and it's the same person, they count as full
// siblings until you record the other parents.
export function siblingsOf(personId, relationships) {
  const parentsOf = (id) =>
    relationships
      .filter((r) => r.type === "parent" && r.b === id)
      .map((r) => r.a);
  const childrenOf = (id) =>
    relationships
      .filter((r) => r.type === "parent" && r.a === id)
      .map((r) => r.b);
  const spousesOf = (id) =>
    relationships
      .filter((r) => r.type === "spouse" && (r.a === id || r.b === id))
      .map((r) => (r.a === id ? r.b : r.a));

  const myParents = parentsOf(personId);

  // Candidates: everyone else who shares at least one parent with me.
  const candidates = new Set();
  for (const parent of myParents) {
    for (const child of childrenOf(parent)) {
      if (child !== personId) candidates.add(child);
    }
  }

  const full = [];
  const half = [];
  for (const c of candidates) {
    const theirParents = parentsOf(c);
    const shared = theirParents.filter((p) => myParents.includes(p));
    const sharesAllOfMine = shared.length === myParents.length;
    const sharesAllOfTheirs = shared.length === theirParents.length;
    if (sharesAllOfMine && sharesAllOfTheirs) {
      full.push(c);
    } else {
      half.push(c);
    }
  }

  // Step-siblings: children of my parents' spouses, minus anyone who
  // already shares blood (candidates) and minus the parents themselves.
  const step = new Set();
  for (const parent of myParents) {
    for (const spouse of spousesOf(parent)) {
      if (myParents.includes(spouse)) continue; // that's just my other parent
      for (const child of childrenOf(spouse)) {
        if (child !== personId && !candidates.has(child)) step.add(child);
      }
    }
  }

  return { full, half, step: [...step] };
}

// Assign each person a generation number (0 = oldest) by walking
// parent edges. Spouses are pulled onto the same row as each other.
export function generationsOf(people, relationships) {
  const gen = {};

  // Start everyone at 0, then repeatedly enforce two rules until nothing
  // changes: a child sits one row below its lowest parent, and spouses
  // share a row. A few passes settle any realistic family graph.
  for (const p of people) gen[p.id] = 0;

  for (let pass = 0; pass < people.length + 2; pass++) {
    let changed = false;
    for (const rel of relationships) {
      if (rel.type === "parent") {
        const want = gen[rel.a] + 1;
        if (gen[rel.b] < want) {
          gen[rel.b] = want;
          changed = true;
        }
      }
      if (rel.type === "spouse") {
        const row = Math.max(gen[rel.a], gen[rel.b]);
        if (gen[rel.a] !== row || gen[rel.b] !== row) {
          gen[rel.a] = row;
          gen[rel.b] = row;
          changed = true;
        }
      }
    }
    if (!changed) break;
  }
  return gen;
}

// Turn people + relationships into React Flow's nodes + edges format,
// with positions computed from generations.
export function toFlowGraph(people, relationships) {
  const gen = generationsOf(people, relationships);

  // Group people by generation so each row can be centered.
  const rows = {};
  for (const p of people) {
    (rows[gen[p.id]] ??= []).push(p);
  }

  // Deterministic order within each row: by birth date, unknowns last,
  // ties broken by name. The layout owns the ordering — so it no longer
  // matters what order the people array arrives in (insertion order during
  // a session, alphabetical from the DB after a reload).
  for (const rowPeople of Object.values(rows)) {
    rowPeople.sort((p1, p2) => {
      const d1 = p1.born ?? "9999";
      const d2 = p2.born ?? "9999";
      if (d1 !== d2) return d1 < d2 ? -1 : 1;
      return p1.name.localeCompare(p2.name);
    });
  }

  const X_GAP = 230;
  const Y_GAP = 170;

  const nodes = [];
  for (const [rowIndex, rowPeople] of Object.entries(rows)) {
    const rowWidth = (rowPeople.length - 1) * X_GAP;
    rowPeople.forEach((p, i) => {
      nodes.push({
        id: p.id,
        type: "person",
        position: { x: i * X_GAP - rowWidth / 2, y: Number(rowIndex) * Y_GAP },
        data: { person: p },
      });
    });
  }

  const edges = relationships.map((rel, i) => ({
    id: `e${i}`,
    source: rel.a,
    target: rel.b,
    type: rel.type === "spouse" ? "straight" : "smoothstep",
    animated: false,
    style:
      rel.type === "spouse"
        ? { strokeDasharray: "6 4", stroke: "#b48ead" }
        : { stroke: "#8a8a8a" },
  }));

  return { nodes, edges };
}
