import { useState, useEffect } from "react";
import { Link } from "wouter";
import { useAuth } from "../lib/auth-context";
import { apiFetch } from "../lib/api";

const TABS = [
  { id: "overview", label: "Overview", icon: "📊" },
  { id: "edit", label: "Edit profile", icon: "✏️" },
  { id: "listings", label: "My listings", icon: "🏠" },
  { id: "messages", label: "Messages", icon: "💬" },
  { id: "notifications", label: "Notifications", icon: "🔔" },
  { id: "phone", label: "Phone & security", icon: "📱" },
];

export default function ProfilePage() {
  const { user, logout, refreshUser } = useAuth();
  const [tab, setTab] = useState("overview");
  const [stats, setStats] = useState({ unread: 0, listings: 0 });
  const [listings, setListings] = useState([]);
  const [loadingListings, setLoadingListings] = useState(false);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState("");
  const [profileErr, setProfileErr] = useState("");

  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [showCodeInput, setShowCodeInput] = useState(false);
  const [phoneLoading, setPhoneLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [phoneMessage, setPhoneMessage] = useState("");
  const [phoneError, setPhoneError] = useState("");

  useEffect(() => {
    if (user) {
      setFirstName(user.firstName || "");
      setLastName(user.lastName || "");
      setPhone(user.phone || "");
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const [n, mine] = await Promise.all([
          apiFetch("/notifications/unread-count"),
          apiFetch("/listings/mine"),
        ]);
        const mineArr = Array.isArray(mine) ? mine : [];
        setStats({
          unread: n.unreadCount ?? 0,
          listings: mineArr.length,
        });
      } catch {
        setStats({ unread: 0, listings: 0 });
      }
    })();
  }, [user]);

  useEffect(() => {
    if (tab !== "listings" || !user) return;
    (async () => {
      setLoadingListings(true);
      try {
        const mine = await apiFetch("/listings/mine");
        setListings(Array.isArray(mine) ? mine : []);
      } catch {
        setListings([]);
      } finally {
        setLoadingListings(false);
      }
    })();
  }, [tab, user]);

  async function saveProfile(e) {
    e.preventDefault();
    setProfileErr("");
    setProfileMsg("");
    setProfileSaving(true);
    try {
      const updated = await apiFetch("/auth/profile", {
        method: "PATCH",
        body: JSON.stringify({ firstName, lastName }),
      });
      await refreshUser();
      setProfileMsg("Profile updated.");
      if (updated?.firstName) setFirstName(updated.firstName);
      if (updated?.lastName) setLastName(updated.lastName);
    } catch (err) {
      setProfileErr(err.message || "Failed to update");
    } finally {
      setProfileSaving(false);
    }
  }

  async function handleSendCode() {
    if (!phone) return;
    setPhoneError("");
    setPhoneLoading(true);
    try {
      await apiFetch("/auth/verify/phone/initiate", {
        method: "POST",
        body: JSON.stringify({ phone }),
      });
      setShowCodeInput(true);
      setPhoneMessage("Verification code sent!");
      startCooldown();
    } catch (err) {
      setPhoneError(err.message);
    } finally {
      setPhoneLoading(false);
    }
  }

  async function handleVerifyCode() {
    if (!code) return;
    setPhoneError("");
    setPhoneLoading(true);
    try {
      await apiFetch("/auth/verify/phone/confirm", {
        method: "POST",
        body: JSON.stringify({ code }),
      });
      setPhoneMessage("Phone verified successfully!");
      setShowCodeInput(false);
      setCode("");
      await refreshUser();
    } catch (err) {
      setPhoneError(err.message);
    } finally {
      setPhoneLoading(false);
    }
  }

  function startCooldown() {
    setCooldown(60);
    const timer = setInterval(() => {
      setCooldown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }

  if (!user) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <p className="text-dark-600">Please sign in.</p>
      </div>
    );
  }

  const initials =
    `${user.firstName?.[0] || ""}${user.lastName?.[0] || ""}`.toUpperCase() ||
    user.email?.[0]?.toUpperCase() ||
    "U";

  return (
    <div className="min-h-screen bg-light-100">
      <div className="container max-w-6xl py-8 md:py-10">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Sidebar */}
          <aside className="lg:w-64 flex-shrink-0">
            <div className="bg-white rounded-2xl shadow-soft border border-light-200 p-5 lg:sticky lg:top-24">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-600 text-white flex items-center justify-center text-lg font-bold">
                  {initials}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-dark-800 truncate">
                    {user.firstName} {user.lastName}
                  </p>
                  <p className="text-xs text-dark-500 truncate">{user.email}</p>
                </div>
              </div>

              <nav className="flex flex-row lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0 -mx-1 px-1 lg:mx-0 lg:px-0">
                {TABS.map((t) =>
                  t.id === "messages" ? (
                    <Link key={t.id} href="/messages">
                      <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm whitespace-nowrap text-dark-600 hover:bg-light-50 cursor-pointer">
                        <span>{t.icon}</span>
                        {t.label}
                      </div>
                    </Link>
                  ) : t.id === "notifications" ? (
                    <Link key={t.id} href="/notifications">
                      <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm whitespace-nowrap text-dark-600 hover:bg-light-50 cursor-pointer">
                        <span>{t.icon}</span>
                        {t.label}
                        {stats.unread > 0 && (
                          <span className="ml-auto bg-error text-white text-[10px] px-1.5 py-0.5 rounded-full">
                            {stats.unread}
                          </span>
                        )}
                      </div>
                    </Link>
                  ) : (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTab(t.id)}
                      className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-left text-sm whitespace-nowrap transition-colors ${
                        tab === t.id
                          ? "bg-primary-50 text-primary-800 font-medium"
                          : "text-dark-600 hover:bg-light-50"
                      }`}
                    >
                      <span>{t.icon}</span>
                      {t.label}
                    </button>
                  )
                )}
              </nav>

              <button
                type="button"
                onClick={logout}
                className="mt-6 w-full btn-outline text-error border-error/30 text-sm"
              >
                Sign out
              </button>
            </div>
          </aside>

          {/* Main */}
          <main className="flex-1 min-w-0">
            {tab === "overview" && (
              <div className="space-y-6">
                <div>
                  <h1 className="font-display text-2xl md:text-3xl font-bold text-dark-800">
                    Dashboard
                  </h1>
                  <p className="text-dark-600 mt-1">
                    Welcome back — manage listings, messages, and alerts in one place.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <button
                    type="button"
                    onClick={() => setTab("listings")}
                    className="bg-white rounded-2xl border border-light-200 p-5 text-left shadow-soft hover:border-primary-200 transition-colors"
                  >
                    <p className="text-dark-500 text-sm">My listings</p>
                    <p className="text-3xl font-bold text-primary-600 mt-1">{stats.listings}</p>
                  </button>
                  <Link href="/notifications">
                    <div className="bg-white rounded-2xl border border-light-200 p-5 text-left shadow-soft hover:border-primary-200 transition-colors cursor-pointer h-full">
                      <p className="text-dark-500 text-sm">Unread alerts</p>
                      <p className="text-3xl font-bold text-dark-800 mt-1">{stats.unread}</p>
                    </div>
                  </Link>
                  <Link href="/messages">
                    <div className="bg-white rounded-2xl border border-light-200 p-5 text-left shadow-soft hover:border-primary-200 transition-colors cursor-pointer h-full">
                      <p className="text-dark-500 text-sm">Messages</p>
                      <p className="text-lg font-semibold text-dark-800 mt-3">Open inbox →</p>
                    </div>
                  </Link>
                </div>

                <div className="bg-white rounded-2xl border border-light-200 p-6 shadow-soft">
                  <h2 className="font-semibold text-dark-800 mb-4">Quick actions</h2>
                  <div className="flex flex-wrap gap-3">
                    <Link href="/listings/new">
                      <span className="btn-primary inline-block cursor-pointer">Add listing</span>
                    </Link>
                    <Link href="/my-listings">
                      <span className="btn-outline inline-block cursor-pointer">Manage listings</span>
                    </Link>
                    <Link href="/notifications">
                      <span className="btn-outline inline-block cursor-pointer">Notifications</span>
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {tab === "edit" && (
              <div className="bg-white rounded-2xl border border-light-200 shadow-soft p-6 md:p-8">
                <h1 className="font-display text-xl font-bold text-dark-800 mb-2">
                  Edit profile
                </h1>
                <p className="text-dark-600 text-sm mb-6">
                  Update how your name appears to other users.
                </p>
                {profileMsg && (
                  <div className="bg-success/10 text-success border border-success/20 rounded-lg p-3 mb-4 text-sm">
                    {profileMsg}
                  </div>
                )}
                {profileErr && (
                  <div className="bg-error/10 text-error border border-error/20 rounded-lg p-3 mb-4 text-sm">
                    {profileErr}
                  </div>
                )}
                <form onSubmit={saveProfile} className="space-y-4 max-w-md">
                  <div>
                    <label className="block text-sm font-medium text-dark-600 mb-1">
                      First name
                    </label>
                    <input
                      className="input w-full"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-dark-600 mb-1">
                      Last name
                    </label>
                    <input
                      className="input w-full"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-dark-600 mb-1">Email</label>
                    <input className="input w-full opacity-70 cursor-not-allowed" readOnly value={user.email} />
                    <p className="text-xs text-dark-500 mt-1">Email cannot be changed here.</p>
                  </div>
                  <button type="submit" className="btn-primary" disabled={profileSaving}>
                    {profileSaving ? "Saving…" : "Save changes"}
                  </button>
                </form>
              </div>
            )}

            {tab === "listings" && (
              <div className="bg-white rounded-2xl border border-light-200 shadow-soft p-6 md:p-8">
                <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                  <h1 className="font-display text-xl font-bold text-dark-800">My listings</h1>
                  <Link href="/listings/new">
                    <span className="btn-primary text-sm cursor-pointer inline-block">+ New listing</span>
                  </Link>
                </div>
                {loadingListings ? (
                  <p className="text-dark-500">Loading…</p>
                ) : listings.length === 0 ? (
                  <p className="text-dark-600">You have no listings yet.</p>
                ) : (
                  <ul className="space-y-3">
                    {listings.map((l) => (
                      <li
                        key={l.id}
                        className="flex flex-wrap items-center justify-between gap-3 border border-light-200 rounded-xl p-4"
                      >
                        <div>
                          <p className="font-medium text-dark-800">{l.title}</p>
                          <p className="text-xs text-dark-500">
                            {l.status} · ETB {Number(l.price).toLocaleString()}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Link href={`/listings/${l.id}`}>
                            <span className="btn-outline text-xs py-1.5 px-3 cursor-pointer">View</span>
                          </Link>
                          <Link href={`/listings/${l.id}/edit`}>
                            <span className="btn-outline text-xs py-1.5 px-3 cursor-pointer">Edit</span>
                          </Link>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="mt-4 text-sm text-dark-500">
                  Full table view:{" "}
                  <Link href="/my-listings">
                    <span className="text-primary-600 hover:underline cursor-pointer">classic my listings page</span>
                  </Link>
                </p>
              </div>
            )}

            {tab === "phone" && (
              <div className="bg-white rounded-2xl border border-light-200 shadow-soft p-6 md:p-8">
                <h1 className="font-display text-xl font-bold text-dark-800 mb-2">
                  Phone &amp; security
                </h1>
                <p className="text-dark-600 text-sm mb-6">
                  Verified phone is required to post listings.
                </p>

                {phoneMessage && (
                  <div className="bg-success/10 text-success border border-success/20 rounded-lg p-3 mb-4 text-sm">
                    {phoneMessage}
                  </div>
                )}
                {phoneError && (
                  <div className="bg-error/10 text-error border border-error/20 rounded-lg p-3 mb-4 text-sm">
                    {phoneError}
                  </div>
                )}

                {user.isPhoneVerified ? (
                  <div className="flex items-center gap-3">
                    <span className="text-success text-xl">✅</span>
                    <div>
                      <p className="font-medium text-dark-800">{user.phone}</p>
                      <p className="text-sm text-success">Phone verified</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4 max-w-md">
                    {!showCodeInput ? (
                      <>
                        <div>
                          <label className="block text-sm font-medium text-dark-600 mb-1">
                            Phone number
                          </label>
                          <input
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            className="input w-full"
                            placeholder="+251912345678"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={handleSendCode}
                          disabled={phoneLoading || !phone}
                          className="btn-primary"
                        >
                          Send verification code
                        </button>
                      </>
                    ) : (
                      <>
                        <p className="text-sm text-dark-600">Enter the code sent to {phone}</p>
                        <div className="flex gap-3 flex-wrap">
                          <input
                            type="text"
                            value={code}
                            onChange={(e) => setCode(e.target.value.toUpperCase())}
                            className="input flex-1 min-w-[140px] font-mono"
                            placeholder="HH123456"
                            maxLength={8}
                          />
                          <button
                            type="button"
                            onClick={handleVerifyCode}
                            disabled={phoneLoading || !code}
                            className="btn-primary"
                          >
                            Verify
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={handleSendCode}
                          disabled={cooldown > 0}
                          className="text-primary-600 text-sm"
                        >
                          {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
