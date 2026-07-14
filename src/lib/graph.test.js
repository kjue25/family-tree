// Unit tests for the pure graph logic — runs on Node's built-in test
// runner, no dependencies: `npm test`
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  relativesOf,
  siblingsOf,
  generationsOf,
  toFlowGraph,
} from "./graph.js";
import { initialPeople, initialRelationships } from "../data/family.js";

// A blended family for the tricky sibling cases:
// dad+mom1 -> kid1 ; dad+mom2 -> kid2 ; mom2+otherdad -> kid3
const blended = [
  { a: "dad", b: "mom1", type: "spouse" },
  { a: "dad", b: "kid1", type: "parent" },
  { a: "mom1", b: "kid1", type: "parent" },
  { a: "dad", b: "mom2", type: "spouse" },
  { a: "dad", b: "kid2", type: "parent" },
  { a: "mom2", b: "kid2", type: "parent" },
  { a: "mom2", b: "kid3", type: "parent" },
  { a: "otherdad", b: "kid3", type: "parent" },
];

test("relativesOf finds parents, children, spouses", () => {
  const diane = relativesOf("diane", initialRelationships);
  assert.deepEqual(diane.parents.sort(), ["rose", "walter"]);
  assert.deepEqual(diane.children.sort(), ["jess", "sam"]);
  assert.deepEqual(diane.spouses, ["marcus"]);
});

test("siblingsOf: full siblings share all parents", () => {
  const sam = siblingsOf("sam", initialRelationships);
  assert.deepEqual(sam, { full: ["jess"], half: [], step: [] });
});

test("siblingsOf: half and step siblings in a blended family", () => {
  const kid1 = siblingsOf("kid1", blended);
  assert.deepEqual(kid1.full, []);
  assert.deepEqual(kid1.half, ["kid2"]);
  assert.deepEqual(kid1.step, ["kid3"]);

  // The asymmetry real families have: kid3 is kid1's step-sibling but
  // kid2's HALF-sibling (they share mom2).
  const kid2 = siblingsOf("kid2", blended);
  assert.deepEqual(kid2.half.sort(), ["kid1", "kid3"]);
  assert.deepEqual(kid2.step, []);
});

test("generationsOf: children sit below parents, spouses share a row", () => {
  const gen = generationsOf(initialPeople, initialRelationships);
  assert.equal(gen.rose, 0);
  assert.equal(gen.walter, 0);
  assert.equal(gen.diane, 1);
  assert.equal(gen.marcus, 1); // spouse pulled onto diane's row
  assert.equal(gen.sam, 2);
  assert.equal(gen.jess, 2);
});

test("toFlowGraph: layout is independent of input array order", () => {
  const reversed = [...initialPeople].reverse();
  const positions = (g) =>
    Object.fromEntries(g.nodes.map((n) => [n.id, n.position]));
  assert.deepEqual(
    positions(toFlowGraph(initialPeople, initialRelationships)),
    positions(toFlowGraph(reversed, initialRelationships))
  );
});

test("toFlowGraph: siblings ordered oldest to youngest", () => {
  const { nodes } = toFlowGraph(initialPeople, initialRelationships);
  const sam = nodes.find((n) => n.id === "sam");
  const jess = nodes.find((n) => n.id === "jess");
  assert.ok(sam.position.x < jess.position.x, "sam (1990) left of jess (1994)");
});
