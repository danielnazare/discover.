"use client";

import { startTransition, useActionState, useRef, useState, type FormEvent } from "react";
import { upload } from "@vercel/blob/client";
import { createTrackAction } from "@/lib/artist/actions";
import { LICENSES } from "@/lib/licenses";

const FIELD =
  "w-full border-b border-current/20 bg-transparent py-2 font-light outline-none placeholder:text-current/40 focus:border-current/60";

// Uploading under "all-rights-reserved" would contradict handing us the
// file to stream — that code exists for curated artists we link to but
// don't host, not for self-published uploads.
const STREAMABLE_LICENSES = Object.values(LICENSES).filter((l) => l.streamable);

function readDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const audio = document.createElement("audio");
    audio.preload = "metadata";
    audio.onloadedmetadata = () => {
      URL.revokeObjectURL(audio.src);
      resolve(audio.duration);
    };
    audio.onerror = () => reject(new Error("Fichier audio illisible."));
    audio.src = URL.createObjectURL(file);
  });
}

export function AddTrackForm() {
  const [state, formAction, pending] = useActionState(createTrackAction, null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setUploadError(null);

    const form = event.currentTarget;
    const file = fileInputRef.current?.files?.[0];
    if (!file) {
      setUploadError("Choisis un fichier audio.");
      return;
    }

    setUploading(true);
    try {
      const durationSec = await readDuration(file);
      const blob = await upload(`audio/${crypto.randomUUID()}-${file.name}`, file, {
        access: "public",
        handleUploadUrl: "/api/blob/upload",
      });

      const formData = new FormData(form);
      formData.set("audioUrl", blob.url);
      formData.set("durationSec", String(durationSec));
      startTransition(() => formAction(formData));
      form.reset();
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "Échec de l'upload.");
    } finally {
      setUploading(false);
    }
  }

  const busy = uploading || pending;

  return (
    <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-6">
      <input name="title" type="text" placeholder="Titre" required className={FIELD} />

      <select name="license" required defaultValue="" className={FIELD}>
        <option value="" disabled>
          Licence
        </option>
        {STREAMABLE_LICENSES.map((license) => (
          <option key={license.code} value={license.code}>
            {license.label}
          </option>
        ))}
      </select>

      <input name="tags" type="text" placeholder="Tags (séparés par des virgules)" className={FIELD} />

      <input
        ref={fileInputRef}
        name="audio"
        type="file"
        accept="audio/*"
        required
        className="text-sm font-light"
      />

      {uploadError && <p className="text-sm text-[#b3271f]">{uploadError}</p>}
      {state && "error" in state && <p className="text-sm text-[#b3271f]">{state.error}</p>}
      {state && "ok" in state && <p className="text-sm opacity-70">Morceau ajouté.</p>}

      <button
        type="submit"
        disabled={busy}
        className="dc-glass self-start rounded-pill bg-[var(--dc-player-fill)] px-8 py-3 text-[#111111] transition-opacity hover:opacity-80 disabled:opacity-50"
      >
        {uploading ? "Envoi…" : pending ? "Enregistrement…" : "Ajouter"}
      </button>
    </form>
  );
}
