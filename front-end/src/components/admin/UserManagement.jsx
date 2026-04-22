import { useState, useEffect } from "react";
import { apiFetch } from "../../lib/api";

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    fetchUsers();
  }, [page, filter]);

  async function fetchUsers() {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page,
        limit: 20,
        ...(filter !== "all" && { [filter]: true }),
        ...(search && { search }),
      });
      const data = await apiFetch(`/admin/users?${params}`);
      setUsers(data.users);
      setTotalPages(data.totalPages);
    } catch (error) {
      console.error("Failed to fetch users:", error);
    } finally {
      setLoading(false);
    }
  }

  async function handleToggleAdmin(userId, currentStatus) {
    if (!confirm(`Are you sure you want to ${currentStatus ? 'remove' : 'grant'} admin privileges?`)) return;
    
    try {
      await apiFetch(`/admin/users/${userId}/toggle-admin`, { method: "PATCH" });
      fetchUsers();
    } catch (error) {
      alert(error.message);
    }
  }

  async function handleToggleSuspend(userId, currentStatus) {
    const action = currentStatus ? "unsuspend" : "suspend";
    if (!confirm(`Are you sure you want to ${action} this user?`)) return;
    
    try {
      await apiFetch(`/admin/users/${userId}/${action}`, { method: "PATCH" });
      fetchUsers();
    } catch (error) {
      alert(error.message);
    }
  }

  async function handleDeleteUser(userId) {
    if (!confirm("Are you sure you want to delete this user? This action cannot be undone.")) return;
    
    try {
      await apiFetch(`/admin/users/${userId}`, { method: "DELETE" });
      fetchUsers();
    } catch (error) {
      alert(error.message);
    }
  }

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="bg-white rounded-xl shadow-soft p-4 border border-light-200">
        <div className="flex flex-wrap gap-4">
          <input
            type="text"
            placeholder="Search users..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && fetchUsers()}
            className="input flex-1 min-w-[200px]"
          />
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="input min-w-[150px]"
          >
            <option value="all">All Users</option>
            <option value="isAdmin">Admins Only</option>
            <option value="isSuspended">Suspended Only</option>
          </select>
          <button onClick={fetchUsers} className="btn-primary">
            Search
          </button>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-xl shadow-soft border border-light-200 overflow-hidden">
        {loading ? (
          <div className="text-center py-12">Loading users...</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-light-100 border-b border-light-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-dark-600 uppercase">User</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-dark-600 uppercase">Email</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-dark-600 uppercase">Phone</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-dark-600 uppercase">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-dark-600 uppercase">Joined</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-dark-600 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-200">
                  {users.map((user) => (
                    <tr key={user.id} className="hover:bg-light-50">
                      <td className="px-6 py-4">
                        <div>
                          <p className="font-medium text-dark-800">
                            {user.firstName} {user.lastName}
                          </p>
                          <p className="text-xs text-dark-500">ID: {user.id.slice(-6)}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          {user.email}
                          {user.isEmailVerified && (
                            <span className="text-success text-xs">✓</span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {user.phone ? (
                          <div className="flex items-center gap-2">
                            {user.phone}
                            {user.isPhoneVerified && (
                              <span className="text-success text-xs">✓</span>
                            )}
                          </div>
                        ) : (
                          <span className="text-dark-400">—</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-1">
                          {user.isAdmin && <span className="badge badge-primary text-xs">Admin</span>}
                          {user.isSuspended && <span className="badge badge-error text-xs">Suspended</span>}
                          {!user.isAdmin && !user.isSuspended && (
                            <span className="badge badge-success text-xs">Active</span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-dark-500">
                        {new Date(user.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleToggleAdmin(user.id, user.isAdmin)}
                            className="text-sm text-primary-600 hover:text-primary-700"
                            title={user.isAdmin ? "Remove Admin" : "Make Admin"}
                          >
                            {user.isAdmin ? "👑" : "👤"}
                          </button>
                          <button
                            onClick={() => handleToggleSuspend(user.id, user.isSuspended)}
                            className={`text-sm ${
                              user.isSuspended 
                                ? "text-success hover:text-success-700" 
                                : "text-warning hover:text-warning-700"
                            }`}
                            title={user.isSuspended ? "Unsuspend" : "Suspend"}
                          >
                            {user.isSuspended ? "✓" : "⛔"}
                          </button>
                          <button
                            onClick={() => handleDeleteUser(user.id)}
                            className="text-sm text-error hover:text-error-700"
                            title="Delete User"
                          >
                            🗑️
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="px-6 py-4 border-t border-light-200 flex items-center justify-between">
              <p className="text-sm text-dark-500">
                Page {page} of {totalPages}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="btn-outline text-sm px-4 py-2 disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="btn-outline text-sm px-4 py-2 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}