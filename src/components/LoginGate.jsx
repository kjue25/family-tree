import { useState } from "react";
import { supabase } from "../lib/supabase.js";

// The family sees a single password field. Under the hood it's real auth:
// one shared Supabase user whose email comes from .env (kept out of this
// public repo), so signInWithPassword gets the pair it needs.

const FAMILY_EMAIL = import.meta.env.VITE_FAMILY_LOGIN_EMAIL;

function LoginGate() {
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState("idle"); // idle | checking | wrong

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus("checking");
    const { error } = await supabase.auth.signInWithPassword({
      email: FAMILY_EMAIL,
      password,
    });
    if (error) {
      setStatus("wrong");
      setPassword("");
    }
    // On success there's nothing to do here: App listens for auth changes
    // and swaps this gate out for the tree.
  }

  return (
    <main className="loginGate">
      <h1>Family Tree</h1>
      <p className="loginHint">Enter the password to view our family tree.</p>
      <form onSubmit={handleSubmit} className="loginForm">
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Family password"
          aria-label="Family password"
          autoFocus
          required
        />
        <button type="submit" disabled={status === "checking"}>
          {status === "checking" ? "Checking…" : "Enter"}
        </button>
      </form>
      {status === "wrong" && (
        <p className="loginError">That's not it — try again, or ask Kylie.</p>
      )}
    </main>
  );
}

export default LoginGate;
