import { useState, useEffect } from "react";
import { apiFetch } from "../../lib/api";
import { Link } from "wouter";

export default function DashboardOverview() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  async function fetchStats() {
    try {
      const data = await apiFetch("/admin/analytics");
      setStats(data);
    } catch (error) {
      console.error("Failed to fetch stats:", error);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return <div className="text-center py-12">Loading analytics...</div>;
  }

  if (!stats) return null;

  const statCards = [
    { label: "Total Users", value: stats.users.total, color: "primary", icon: "👥" },
    { label: "Total Listings", value: stats.listings.total, color: "accent", icon: "🏠" },
    { label: "Pending Approvals", value: stats.listings.pending, color: "warning", icon: "⏳" },
    { label: "Open Complaints", value: stats.complaints.open, color: "error", icon: "⚠️" },
    { label: "Total Revenue", value: `ETB ${stats.payments.total.toLocaleString()}`, color: "success", icon: "💰" },
    { label: "Bot Interactions", value: stats.botInteractions, color: "energy", icon: "🤖" },
  ];

  return (
    <div className="space-y-8">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {statCards.map((stat) => (
          <div key={stat.label} className="bg-white rounded-xl shadow-soft p-6 border border-light-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-dark-500 text-sm">{stat.label}</p>
                <p className="text-3xl font-bold text-dark-800 mt-2">{stat.value}</p>
              </div>
              <div className={`text-4xl opacity-20`}>{stat.icon}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Listing Status Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-soft p-6 border border-light-200">
          <h3 className="text-lg font-semibold text-dark-800 mb-4">Listing Status</h3>
          <div className="space-y-3">
            {Object.entries(stats.listings).map(([key, value]) => {
              if (key === "total") return null;
              return (
                <div key={key} className="flex items-center justify-between">
                  <span className="text-dark-600 capitalize">{key}</span>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-dark-800">{value}</span>
                    <div className="w-24 bg-light-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${
                          key === "approved" ? "bg-success" :
                          key === "pending" ? "bg-warning" :
                          key === "rejected" ? "bg-error" : "bg-primary-500"
                        }`}
                        style={{ width: `${(value / stats.listings.total) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Complaint Status */}
        <div className="bg-white rounded-xl shadow-soft p-6 border border-light-200">
          <h3 className="text-lg font-semibold text-dark-800 mb-4">Complaint Status</h3>
          <div className="space-y-3">
            {Object.entries(stats.complaints).map(([key, value]) => {
              if (key === "total") return null;
              return (
                <div key={key} className="flex items-center justify-between">
                  <span className="text-dark-600 capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-dark-800">{value}</span>
                    <div className="w-24 bg-light-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${
                          key === "open" ? "bg-error" :
                          key === "inProgress" ? "bg-warning" :
                          key === "resolved" ? "bg-success" : "bg-dark-400"
                        }`}
                        style={{ width: `${(value / stats.complaints.total) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Users */}
        <div className="bg-white rounded-xl shadow-soft p-6 border border-light-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-dark-800">Recent Users</h3>
            <Link href="/admin">
              <span className="text-primary-600 text-sm cursor-pointer">View All →</span>
            </Link>
          </div>
          <div className="space-y-3">
            {stats.recent.users.map((user) => (
              <div key={user.id} className="flex items-center justify-between py-2 border-b border-light-100 last:border-0">
                <div>
                  <p className="font-medium text-dark-800">
                    {user.firstName} {user.lastName}
                  </p>
                  <p className="text-sm text-dark-500">{user.email}</p>
                </div>
                <span className="text-xs text-dark-400">
                  {new Date(user.createdAt).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Listings */}
        <div className="bg-white rounded-xl shadow-soft p-6 border border-light-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-dark-800">Recent Listings</h3>
            <Link href="/admin">
              <span className="text-primary-600 text-sm cursor-pointer">View All →</span>
            </Link>
          </div>
          <div className="space-y-3">
            {stats.recent.listings.map((listing) => (
              <div key={listing.id} className="flex items-center justify-between py-2 border-b border-light-100 last:border-0">
                <div className="flex-1">
                  <p className="font-medium text-dark-800 truncate">{listing.title}</p>
                  <p className="text-sm text-dark-500">
                    ETB {listing.price.toLocaleString()} • {listing.status}
                  </p>
                </div>
                <span className={`badge text-xs ${
                  listing.status === "approved" ? "badge-success" :
                  listing.status === "pending" ? "badge-warning" : "badge-error"
                }`}>
                  {listing.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}