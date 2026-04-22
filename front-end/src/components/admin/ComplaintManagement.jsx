import { useState, useEffect } from "react";
import { apiFetch } from "../../lib/api";

export default function ComplaintManagement() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [stats, setStats] = useState({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [updateData, setUpdateData] = useState({ status: "", adminNotes: "", resolution: "" });

  const complaintTypes = [
    "listing_inaccurate",
    "owner_misconduct",
    "scam_suspicion",
    "inappropriate_content",
    "payment_issue",
    "chat_misconduct",
    "other"
  ];

  const statusOptions = ["open", "in_progress", "resolved", "dismissed"];

  useEffect(() => {
    fetchComplaints();
  }, [page, statusFilter, typeFilter]);

  async function fetchComplaints() {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page,
        limit: 20,
        ...(statusFilter && { status: statusFilter }),
        ...(typeFilter && { type: typeFilter }),
      });
      const data = await apiFetch(`/admin/complaints?${params}`);
      setComplaints(data.complaints);
      setStats(data.stats);
      setTotalPages(data.totalPages);
    } catch (error) {
      console.error("Failed to fetch complaints:", error);
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdateStatus(complaintId) {
    try {
      await apiFetch(`/admin/complaints/${complaintId}/status`, {
        method: "PATCH",
        body: JSON.stringify(updateData),
      });
      setShowModal(false);
      setSelectedComplaint(null);
      setUpdateData({ status: "", adminNotes: "", resolution: "" });
      fetchComplaints();
    } catch (error) {
      alert(error.message);
    }
  }

  async function handleDeleteComplaint(complaintId) {
    if (!confirm("Delete this complaint? This cannot be undone.")) return;
    
    try {
      await apiFetch(`/admin/complaints/${complaintId}`, { method: "DELETE" });
      fetchComplaints();
    } catch (error) {
      alert(error.message);
    }
  }

  function openUpdateModal(complaint) {
    setSelectedComplaint(complaint);
    setUpdateData({
      status: complaint.status,
      adminNotes: complaint.adminNotes || "",
      resolution: complaint.resolution || "",
    });
    setShowModal(true);
  }

  function getStatusBadge(status) {
    const badges = {
      open: "badge-error",
      in_progress: "badge-warning",
      resolved: "badge-success",
      dismissed: "badge-neutral",
    };
    return badges[status] || "badge-neutral";
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-soft p-4 border border-light-200">
          <p className="text-dark-500 text-sm">Open</p>
          <p className="text-2xl font-bold text-error">{stats.open || 0}</p>
        </div>
        <div className="bg-white rounded-xl shadow-soft p-4 border border-light-200">
          <p className="text-dark-500 text-sm">In Progress</p>
          <p className="text-2xl font-bold text-warning">{stats.in_progress || 0}</p>
        </div>
        <div className="bg-white rounded-xl shadow-soft p-4 border border-light-200">
          <p className="text-dark-500 text-sm">Resolved</p>
          <p className="text-2xl font-bold text-success">{stats.resolved || 0}</p>
        </div>
        <div className="bg-white rounded-xl shadow-soft p-4 border border-light-200">
          <p className="text-dark-500 text-sm">Dismissed</p>
          <p className="text-2xl font-bold text-dark-600">{stats.dismissed || 0}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-soft p-4 border border-light-200">
        <div className="flex flex-wrap gap-4">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input min-w-[150px]"
          >
            <option value="">All Status</option>
            {statusOptions.map(s => (
              <option key={s} value={s}>{s.replace("_", " ").toUpperCase()}</option>
            ))}
          </select>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="input min-w-[200px]"
          >
            <option value="">All Types</option>
            {complaintTypes.map(t => (
              <option key={t} value={t}>{t.replace(/_/g, " ").toUpperCase()}</option>
            ))}
          </select>
          <button onClick={fetchComplaints} className="btn-primary">
            Filter
          </button>
        </div>
      </div>

      {/* Complaints Table */}
      <div className="bg-white rounded-xl shadow-soft border border-light-200 overflow-hidden">
        {loading ? (
          <div className="text-center py-12">Loading complaints...</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-light-100 border-b border-light-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-dark-600 uppercase">Complaint</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-dark-600 uppercase">Type</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-dark-600 uppercase">Listing</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-dark-600 uppercase">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-dark-600 uppercase">Created</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-dark-600 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-200">
                  {complaints.map((complaint) => (
                    <tr key={complaint.id} className="hover:bg-light-50">
                      <td className="px-6 py-4">
                        <p className="font-medium text-dark-800">{complaint.userEmail}</p>
                        <p className="text-sm text-dark-500 line-clamp-2">{complaint.description}</p>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm capitalize">
                          {complaint.type.replace(/_/g, " ")}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {complaint.listingTitle ? (
                          <a 
                            href={`/listings/${complaint.listingId}`}
                            target="_blank"
                            className="text-primary-600 hover:underline"
                          >
                            {complaint.listingTitle}
                          </a>
                        ) : (
                          <span className="text-dark-400">—</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`badge text-xs ${getStatusBadge(complaint.status)}`}>
                          {complaint.status.replace("_", " ")}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-dark-500">
                        {new Date(complaint.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2">
                          <button
                            onClick={() => openUpdateModal(complaint)}
                            className="text-primary-600 text-sm"
                            title="Update Status"
                          >
                            ✏️
                          </button>
                          <button
                            onClick={() => handleDeleteComplaint(complaint.id)}
                            className="text-error text-sm"
                            title="Delete"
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

      {/* Update Modal */}
      {showModal && selectedComplaint && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-elevated max-w-lg w-full mx-4 p-6">
            <h3 className="text-xl font-display font-bold text-dark-800 mb-4">
              Update Complaint
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-dark-600 mb-1">
                  Status
                </label>
                <select
                  value={updateData.status}
                  onChange={(e) => setUpdateData({ ...updateData, status: e.target.value })}
                  className="input w-full"
                >
                  {statusOptions.map(s => (
                    <option key={s} value={s}>{s.replace("_", " ").toUpperCase()}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-dark-600 mb-1">
                  Admin Notes
                </label>
                <textarea
                  value={updateData.adminNotes}
                  onChange={(e) => setUpdateData({ ...updateData, adminNotes: e.target.value })}
                  className="input w-full"
                  rows="3"
                  placeholder="Internal notes..."
                />
              </div>

              {(updateData.status === "resolved" || updateData.status === "dismissed") && (
                <div>
                  <label className="block text-sm font-medium text-dark-600 mb-1">
                    Resolution
                  </label>
                  <textarea
                    value={updateData.resolution}
                    onChange={(e) => setUpdateData({ ...updateData, resolution: e.target.value })}
                    className="input w-full"
                    rows="3"
                    placeholder="Resolution details..."
                  />
                </div>
              )}
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => handleUpdateStatus(selectedComplaint.id)}
                className="btn-primary flex-1"
              >
                Update
              </button>
              <button
                onClick={() => setShowModal(false)}
                className="btn-outline flex-1"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}