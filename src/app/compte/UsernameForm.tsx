"use client";

import { useActionState, useState } from "react";
import { updateUsernameAction } from "@/lib/auth/actions";
import { normalizeUsername } from "@/lib/username";
import { ERROR, FIELD, LINK } from "@/components/auth/styles";

/**
 * The account page's title doubles as the username editor: shows
 * @username with a "modifier" link, swaps to a field in place.
 */
export function UsernameForm({ username }: { username: string }) {
  const [state, formAction, pending] = useActionState(updateUsernameAction, null);
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(username);
  const current = state && "ok" in state ? state.ok : username;

  if (!editing || (state && "ok" in state && state.ok === normalizeUsername(value))) {
    return (
      <div className="flex items-baseline gap-4">
        <h1 className="text-[56px] font-semibold leading-[1.05]">@{current}</h1>
        <button type="button" onClick={() => { setValue(current); setEditing(true); }} className={`${LINK} font-light`}>
          modifier
        </button>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex max-w-sm flex-col gap-3">
      <input
        name="username"
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        autoFocus
        required
        aria-label="Pseudo"
        className={`${FIELD} text-[32px] font-semibold`}
      />
      <p className="text-xs font-light opacity-60">discover/profil/{normalizeUsername(value) || "ton-pseudo"}</p>
      {state && "error" in state && <p className={ERROR}>{state.error}</p>}
      <div className="flex gap-4">
        <button type="submit" disabled={pending} className="rounded-pill bg-ink px-6 py-2 text-surface disabled:opacity-50">
          {pending ? "Enregistrement…" : "Enregistrer"}
        </button>
        <button type="button" onClick={() => setEditing(false)} className={`${LINK} font-light`}>
          Annuler
        </button>
      </div>
    </form>
  );
}
