import { useState } from "react";
import { Link, useLocation } from "wouter";
import { apiFetch } from "../lib/api";
import { useAuth } from "../lib/auth-context";

const TYPES = [
  { value: "chat_misconduct", label: "Chat / messaging misconduct" },
  { value: "listing_inaccurate", label: "Inaccurate listing" },
  { value: "owner_misconduct", label: "Owner misconduct" },
  { value: "scam_suspicion", label: "Scam suspicion" },
  { value: "inappropriate_content", label: "Inappropriate content" },
  { value: "payment_issue", label: "Payment issue" },
  { value: "other", label: "Other" },
];

function readQuery() {
  const q = new URLSearchParams(
    typeof window !== "undefined" ? window.location.search : ""
  );
  return {
    listingId: q.get("listingId") || "",
    reportedUserId: q.get("reportedUserId") || "",
    conversationId: q.get("conversationId") || "",
    listingTitle: q.get("listingTitle") || "",
  };
}

export default function ComplaintPage() {
  const { user, loading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  const query = readQuery();
  const [type, setType] = useState("chat_misconduct");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setErr("");
    if (!query.listingId) {
      setErr("Missing listing. Open this page from a conversation using “Report issue”.");
      return;
    }
    if (description.trim().length < 10) {
      setErr("Please describe the issue in at least 10 characters.");
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch("/complaints", {
        method: "POST",
        body: JSON.stringify({
          listingId: query.listingId,
          type,
          description: description.trim(),
          ...(query.reportedUserId ? { reportedUserId: query.reportedUserId } : {}),
          ...(query.conversationId ? { conversationId: query.conversationId } : {}),
        }),
      });
      setDone(true);
    } catch (e2) {
      setErr(e2.message || "Failed to submit");
    } finally {
      setSubmitting(false);
    }
  }

  if (authLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-dark-600">
        Loading…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container max-w-lg py-16">
        <div className="bg-white rounded-2xl shadow-soft border border-light-200 p-8 text-center">
          <h1 className="font-display text-xl font-bold text-dark-800 mb-2">
            Sign in to report an issue
          </h1>
          <p className="text-dark-600 mb-6">
            Reports are tied to your account for follow-up.
          </p>
          <Link href="/login">
            <button type="button" className="btn-primary">
              Sign in
            </button>
          </Link>
        </div>
      </div>
    );
  }

  if (done) {
    return (
      <div className="container max-w-lg py-16">
        <div className="bg-white rounded-2xl shadow-soft border border-light-200 p-8 text-center">
          <div className="text-4xl mb-4">✓</div>
          <h1 className="font-display text-xl font-bold text-dark-800 mb-2">
            Report received
          </h1>
          <p className="text-dark-600 mb-6">
            An administrator will review your complaint. You can check status under your account when we add a history view.
          </p>
          <Link href="/messages">
            <button type="button" className="btn-primary">
              Back to messages
            </button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container max-w-xl py-10">
      <div className="mb-6">
        <Link href="/messages">
          <span className="text-sm text-primary-600 hover:underline cursor-pointer">
            ← Messages
          </span>
        </Link>
        <h1 className="font-display text-2xl font-bold text-dark-800 mt-2">
          Report an issue
        </h1>
        <p className="text-dark-600 text-sm mt-1">
          Your report includes the listing and who is involved. Only use this for real problems; misuse may affect your account.
        </p>
      </div>

      <div className="bg-light-50 rounded-xl border border-light-200 p-4 mb-6 text-sm space-y-1">
        <p>
          <span className="text-dark-500">Listing: </span>
          <span className="font-medium text-dark-800">
            {query.listingTitle || query.listingId || "—"}
          </span>
        </p>
        {query.reportedUserId && (
          <p>
            <span className="text-dark-500">Reported user id: </span>
            <span className="font-mono text-xs text-dark-800">{query.reportedUserId}</span>
          </p>
        )}
        {!query.listingId && (
          <p className="text-warning font-medium">
            No listing selected. Use “Report issue” from a chat thread.
          </p>
        )}
      </div>

      <form onSubmit={onSubmit} className="bg-white rounded-2xl shadow-soft border border-light-200 p-6 space-y-4">
        {err && (
          <div className="bg-error/10 text-error border border-error/20 rounded-lg px-3 py-2 text-sm">
            {err}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-dark-700 mb-1">Type</label>
          <select
            className="input w-full"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            {TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-dark-700 mb-1">
            What happened?
          </label>
          <textarea
            className="input w-full min-h-[140px]"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Give enough detail for an admin to understand (minimum 10 characters)."
            required
          />
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            className="btn-primary flex-1"
            disabled={submitting || !query.listingId}
          >
            {submitting ? "Submitting…" : "Submit to admin"}
          </button>
          <button
            type="button"
            className="btn-outline"
            onClick={() => setLocation("/messages")}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
