"use client";

import { useState, type FormEvent } from "react";
import type { Account } from "@/lib/types";

type Props = {
  account: Account;
  onSave: (issuer: string, label: string) => Promise<string | null>;
  onClose: () => void;
};

export default function EditAccountModal({ account, onSave, onClose }: Props) {
  const [issuer, setIssuer] = useState(account.issuer);
  const [label, setLabel] = useState(account.label);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const err = await onSave(issuer, label);
    setSaving(false);
    if (err) setError(err);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 px-4">
      <div className="w-full max-w-md rounded-card border border-border bg-panel p-6 shadow-soft">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-ink">Edit account</h2>
          <button
            onClick={onClose}
            className="text-muted hover:text-ink"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs text-muted">
              Service (e.g. GitHub)
            </label>
            <input
              value={issuer}
              onChange={(e) => setIssuer(e.target.value)}
              autoFocus
              className="w-full rounded-control border border-border bg-bg px-3 py-2 text-ink outline-none focus:border-accent"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-muted">
              Account (e.g. you@email.com)
            </label>
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="w-full rounded-control border border-border bg-bg px-3 py-2 text-ink outline-none focus:border-accent"
            />
          </div>
          {error && <p className="text-sm text-danger">{error}</p>}
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-control bg-accent py-2.5 font-medium text-white disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save changes"}
          </button>
        </form>
      </div>
    </div>
  );
}
