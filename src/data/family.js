// PHASE 2 NOTE: the app no longer reads this file — data now lives in
// Supabase (see supabase/schema.sql, which seeds this same sample family).
// Kept as the reference copy of the data shape. Do not commit real family
// data to any repo.
//
// people: one object per person. Only id + name are required; everything
// else is optional and renders conditionally (same pattern as timeline.js).
//
// relationships: edges between people.
//   { a, b, type: "parent" }  means  a is a parent of b
//   { a, b, type: "spouse" }  means  a and b are/were spouses

export const initialPeople = [
  {
    id: "rose",
    name: "Rose Example",
    born: "1938-03-14",
    died: "2011-06-02",
    birthplace: "Fresno, CA",
    bio: "Matriarch. Taught third grade for 31 years. Made the good dumplings.",
    stories: [
      {
        title: "The dumpling incident",
        text: "Every Lunar New Year, Rose insisted on making 200 dumplings by hand...",
      },
    ],
  },
  {
    id: "walter",
    name: "Walter Example",
    born: "1935-11-20",
    died: "2004-01-15",
    birthplace: "Sacramento, CA",
    bio: "Rose's husband. Postal worker, amateur radio operator, terrible whistler.",
  },
  {
    id: "diane",
    name: "Diane Example",
    born: "1962-07-08",
    birthplace: "Fresno, CA",
    bio: "Rose and Walter's daughter. Nurse. Keeper of the family recipes.",
  },
  {
    id: "marcus",
    name: "Marcus Example",
    born: "1960-02-27",
    birthplace: "Oakland, CA",
    bio: "Diane's husband. High school basketball coach.",
  },
  {
    id: "sam",
    name: "Sam Example",
    born: "1990-09-12",
    birthplace: "Los Angeles, CA",
    bio: "Diane and Marcus's first kid. Software engineer, which explains this website.",
    stories: [
      {
        title: "Why this site exists",
        text: "Sam started recording interviews with Grandma Rose in 2009...",
      },
    ],
  },
  {
    id: "jess",
    name: "Jess Example",
    born: "1994-04-30",
    birthplace: "Los Angeles, CA",
    bio: "Diane and Marcus's second kid. Marine biologist.",
  },
];

export const initialRelationships = [
  { a: "rose", b: "walter", type: "spouse" },
  { a: "rose", b: "diane", type: "parent" },
  { a: "walter", b: "diane", type: "parent" },
  { a: "diane", b: "marcus", type: "spouse" },
  { a: "diane", b: "sam", type: "parent" },
  { a: "marcus", b: "sam", type: "parent" },
  { a: "diane", b: "jess", type: "parent" },
  { a: "marcus", b: "jess", type: "parent" },
];
