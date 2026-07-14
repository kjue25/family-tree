import { createClient } from "@supabase/supabase-js";

// Vite exposes env vars that start with VITE_ to browser code — which is
// why credentials that must stay secret can never use that prefix. These
// two are fine: the URL and anon key are designed to be public. What the
// anon key may DO is controlled by row-level security policies in the
// database (open in Phase 2 for sample data; locked to logged-in users in
// Phase 3).

const url = import.meta.env.VITE_SUPABASE_URL;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!url || !publishableKey) {
  throw new Error(
    "Missing Supabase config: copy .env.example to .env and fill in " +
      "VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY, then restart `npm run dev`."
  );
}

export const supabase = createClient(url, publishableKey);
