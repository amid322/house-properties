import { useState, useEffect, useRef } from "react";
import { Link } from "wouter";
import { apiFetch, getApiOrigin } from "../lib/api";
import { useAuth } from "../lib/auth-context";
import io from "socket.io-client";
import { getNotificationHref } from "../lib/notificationLinks";

export default function NotificationBell() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    function onDocClick(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("click", onDocClick);
    return () => document.removeEventListener("click", onDocClick);
  }, []);

  useEffect(() => {
    if (!user) {
      setItems([]);
      setUnreadCount(0);
      return;
    }

    let cancelled = false;
    const token = localStorage.getItem("token");
    const socket = io(getApiOrigin(), {
      path: "/api/socket.io",
      auth: { token },
    });

    const refreshUnreadCount = async () => {
      try {
        const data = await apiFetch("/notifications/unread-count");
        if (!cancelled) {
          setUnreadCount(data.unreadCount ?? 0);
        }
      } catch {
        if (!cancelled) {
          setUnreadCount(0);
        }
      }
    };

    const onNotification = (n) => {
      if (cancelled) return;

      setItems((prev) => {
        const next = [n, ...prev.filter((x) => x.id !== n.id)];
        return next.slice(0, 12);
      });
      refreshUnreadCount();
    };

    socket.on("notification", onNotification);

    (async () => {
      setLoading(true);
      try {
        const data = await apiFetch("/notifications?limit=8");
        if (!cancelled) {
          setItems(data.notifications || []);
          setUnreadCount(data.unreadCount ?? 0);
        }
      } catch {
        if (!cancelled) {
          setItems([]);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      socket.off("notification", onNotification);
      socket.disconnect();
    };
  }, [user]);

  async function markRead(id, e) {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    try {
      await apiFetch(`/notifications/${id}/read`, { method: "PATCH" });
      setItems((prev) =>
        prev.map((x) => (x.id === id ? { ...x, read: true, readAt: new Date() } : x))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      /* ignore */
    }
  }

  if (!user) return null;

  return (
    <div className="relative" ref={wrapRef}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="relative p-2 rounded-lg hover:bg-light-100 transition-colors"
        aria-label="Notifications"
      >
        <span className="text-xl" aria-hidden>
          🔔
        </span>
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 bg-error text-white text-[10px] font-bold min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-96 max-w-[calc(100vw-2rem)] bg-white rounded-xl shadow-elevated border border-light-200 max-h-[min(420px,70vh)] overflow-hidden z-[60] flex flex-col">
          <div className="px-4 py-3 border-b border-light-200 flex items-center justify-between bg-light-50/80">
            <span className="font-semibold text-dark-800 text-sm">Notifications</span>
            <Link href="/notifications">
              <span
                className="text-xs text-primary-600 hover:underline cursor-pointer"
                onClick={() => setOpen(false)}
              >
                View all
              </span>
            </Link>
          </div>
          <div className="overflow-y-auto flex-1">
            {loading ? (
              <p className="p-6 text-center text-dark-500 text-sm">Loading…</p>
            ) : items.length === 0 ? (
              <p className="p-6 text-center text-dark-500 text-sm">You&apos;re all caught up.</p>
            ) : (
              items.map((n) => (
                <Link key={n.id} href={getNotificationHref(n)}>
                  <div
                    className={`block px-4 py-3 border-b border-light-100 hover:bg-light-50 cursor-pointer ${
                      !n.read ? "bg-primary-50/40" : ""
                    }`}
                    onClick={() => {
                      if (!n.read) markRead(n.id);
                      setOpen(false);
                    }}
                  >
                    <p className="text-sm font-medium text-dark-800 line-clamp-1">{n.title}</p>
                    <p className="text-xs text-dark-600 line-clamp-2 mt-0.5">{n.message}</p>
                    <p className="text-[10px] text-dark-400 mt-1">
                      {n.createdAt && new Date(n.createdAt).toLocaleString()}
                    </p>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
