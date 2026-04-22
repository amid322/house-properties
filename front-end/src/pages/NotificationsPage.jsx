import { useEffect, useState } from "react";
import { Link } from "wouter";
import { apiFetch } from "../lib/api";
import { useAuth } from "../lib/auth-context";
import { getNotificationHref, getReplyHref } from "../lib/notificationLinks";

export default function NotificationsPage() {
  const { user, loading: authLoading } = useAuth();
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    setErr("");
    try {
      const res = await apiFetch("/notifications?limit=50");
      setData(res);
    } catch (e) {
      setErr(e.message || "Failed to load");
    }
  }

  useEffect(() => {
    if (user) load();
  }, [user]);

  async function markAllRead() {
    setBusy(true);
    try {
      await apiFetch("/notifications/read-all", { method: "PATCH" });
      await load();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function removeOne(id) {
    try {
      await apiFetch(`/notifications/${id}`, { method: "DELETE" });
      await load();
    } catch (e) {
      setErr(e.message);
    }
  }

  if (authLoading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center text-dark-600">
        Loading…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container max-w-lg py-16 text-center">
        <p className="text-dark-600 mb-4">Sign in to see notifications.</p>
        <Link href="/login">
          <span className="btn-primary inline-block cursor-pointer">Sign in</span>
        </Link>
      </div>
    );
  }

  const list = data?.notifications || [];

  return (
    <div className="min-h-screen bg-light-100 py-8">
      <div className="container max-w-3xl">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="font-display text-2xl font-bold text-dark-800">Notifications</h1>
            <p className="text-dark-600 text-sm mt-1">
              Messages, favorites, reviews, and listing updates.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              className="btn-outline text-sm"
              disabled={busy || !list.some((n) => !n.read)}
              onClick={markAllRead}
            >
              Mark all read
            </button>
            <Link href="/">
              <span className="btn-outline text-sm inline-block cursor-pointer">Home</span>
            </Link>
          </div>
        </div>

        {err && (
          <div className="bg-error/10 text-error border border-error/20 rounded-lg px-4 py-3 text-sm mb-4">
            {err}
          </div>
        )}

        <div className="space-y-3">
          {list.length === 0 ? (
            <div className="bg-white rounded-2xl border border-light-200 p-12 text-center text-dark-500">
              No notifications yet.
            </div>
          ) : (
            list.map((n) => (
              <div
                key={n.id}
                className={`bg-white rounded-2xl border shadow-soft overflow-hidden ${
                  !n.read ? "border-primary-200 ring-1 ring-primary-100" : "border-light-200"
                }`}
              >
                <div className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] uppercase tracking-wide text-dark-500 font-medium">
                        {n.type?.replace(/_/g, " ")}
                      </span>
                      <h2 className="font-semibold text-dark-800 mt-1">{n.title}</h2>
                      <p className="text-dark-600 text-sm mt-2 whitespace-pre-wrap">{n.message}</p>
                      <p className="text-xs text-dark-400 mt-2">
                        {n.createdAt && new Date(n.createdAt).toLocaleString()}
                      </p>
                    </div>
                    {!n.read && (
                      <span className="badge badge-primary text-xs shrink-0">New</span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-light-100">
                    <Link href={getNotificationHref(n)}>
                      <span className="btn-primary text-sm py-2 px-4 inline-block cursor-pointer">
                        Open
                      </span>
                    </Link>
                    {(n.type === "message" || n.type === "payment_request") && (
                      <Link href={getReplyHref(n)}>
                        <span className="btn-outline text-sm py-2 px-4 inline-block cursor-pointer">
                          Reply in chat
                        </span>
                      </Link>
                    )}
                    <button
                      type="button"
                      className="btn-outline text-sm text-error border-error/30"
                      onClick={() => removeOne(n.id)}
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
