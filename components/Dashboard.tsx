"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Account } from "@/lib/types";
import AddAccountModal from "./AddAccountModal";
import CodeCard from "./CodeCard";
import EditAccountModal from "./EditAccountModal";
import FaceIdSettings from "./FaceIdSettings";

type AddPayload = {
  uri?: string;
  issuer?: string;
  label?: string;
  secret?: string;
};

const INACTIVITY_LOCK_MS = 3 * 60 * 1000;
const ACTIVITY_EVENTS = [
  "mousemove",
  "mousedown",
  "keydown",
  "touchstart",
  "scroll",
] as const;

export default function Dashboard() {
  const router = useRouter();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [secondsUntilLock, setSecondsUntilLock] = useState(
    INACTIVITY_LOCK_MS / 1000
  );
  const lastActivityRef = useRef(Date.now());

  useEffect(() => {
    fetch("/api/accounts")
      .then((res) => res.json())
      .then((data) => setAccounts(data.accounts || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function handleAdd(payload: AddPayload): Promise<string | null> {
    try {
      const res = await fetch("/api/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) return data.error || "Could not add account.";
      setAccounts(data.accounts);
      setShowAdd(false);
      return null;
    } catch {
      return "Network error. Try again.";
    }
  }

  async function handleSaveEdit(issuer: string, label: string): Promise<string | null> {
    if (!editingAccount) return null;
    try {
      const res = await fetch(`/api/accounts/${editingAccount.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ issuer, label }),
      });
      const data = await res.json();
      if (!res.ok) return data.error || "Could not save changes.";
      setAccounts(data.accounts);
      setEditingAccount(null);
      return null;
    } catch {
      return "Network error. Try again.";
    }
  }

  async function handleDelete(id: string) {
    const previous = accounts;
    setAccounts((accts) => accts.filter((a) => a.id !== id));
    try {
      const res = await fetch(`/api/accounts/${id}`, { method: "DELETE" });
      if (!res.ok) setAccounts(previous);
    } catch {
      setAccounts(previous);
    }
  }

  const handleLogout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }, [router]);

  useEffect(() => {
    const markActivity = () => {
      lastActivityRef.current = Date.now();
    };

    ACTIVITY_EVENTS.forEach((event) =>
      window.addEventListener(event, markActivity, { passive: true })
    );

    const interval = setInterval(() => {
      const remainingMs =
        INACTIVITY_LOCK_MS - (Date.now() - lastActivityRef.current);
      if (remainingMs <= 0) {
        setSecondsUntilLock(0);
        handleLogout();
        return;
      }
      setSecondsUntilLock(Math.ceil(remainingMs / 1000));
    }, 1000);

    return () => {
      clearInterval(interval);
      ACTIVITY_EVENTS.forEach((event) =>
        window.removeEventListener(event, markActivity)
      );
    };
  }, [handleLogout]);

  const lockMinutes = Math.floor(secondsUntilLock / 60);
  const lockSeconds = secondsUntilLock % 60;
  const lockCountdown = `${lockMinutes}:${String(lockSeconds).padStart(2, "0")}`;
  const lockUrgency =
    secondsUntilLock <= 15 ? "danger" : secondsUntilLock <= 60 ? "warn" : null;

  return (
    <main className="min-h-screen bg-bg px-4 py-8">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex items-center justify-between gap-3">
          <h1 className="text-xl font-semibold text-ink">Authenticator</h1>
          <div className="hidden flex-1 justify-center sm:flex">
            <div
              className={`rounded-control border px-3 py-1.5 text-xs shadow-soft ${
                lockUrgency === "danger"
                  ? "border-danger/30 bg-danger/10 text-danger"
                  : lockUrgency === "warn"
                    ? "border-warn/30 bg-warn/10 text-warn"
                    : "border-border bg-panel text-muted"
              }`}
            >
              Auto-lock in{" "}
              <span className="font-mono tabular-nums">{lockCountdown}</span>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setShowAdd(true)}
              className="rounded-control bg-accent px-4 py-2 text-sm font-medium text-white"
            >
              + Add account
            </button>
            <button
              onClick={handleLogout}
              className="rounded-control border border-border px-4 py-2 text-sm text-muted hover:border-accent/40 hover:text-ink"
            >
              Lock
            </button>
          </div>
        </div>

        <FaceIdSettings />

        {loading ? (
          <p className="text-muted">Loading…</p>
        ) : accounts.length === 0 ? (
          <div className="rounded-card border border-dashed border-border p-10 text-center text-muted">
            No accounts yet. Add one to get started.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {accounts.map((account) => (
              <CodeCard
                key={account.id}
                account={account}
                onEdit={setEditingAccount}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </div>

      {showAdd && (
        <AddAccountModal onAdd={handleAdd} onClose={() => setShowAdd(false)} />
      )}
      {editingAccount && (
        <EditAccountModal
          account={editingAccount}
          onSave={handleSaveEdit}
          onClose={() => setEditingAccount(null)}
        />
      )}
    </main>
  );
}
