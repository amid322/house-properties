import { useState, useEffect } from "react";
import { apiFetch } from "../../lib/api";

export default function ListingManagement() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedListings, setSelectedListings] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    fetchListings();
  }, [page, statusFilter]);

  async function fetchListings() {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page,
        limit: 20,
        ...(statusFilter && { status: statusFilter }),
      });
      const data = await apiFetch(`/admin/listings?${params}`);
      setListings(data.listings);
      setTotalPages(data.totalPages);
    } catch (error) {
      console.error("Failed to fetch listings:", error);
    } finally {
      setLoading(false);
    }
  }

  async function handleStatusUpdate(listingId, action) {
    try {
      await apiFetch(`/admin/listings/${listingId}/${action}`, { method: "PATCH" });
      fetchListings();
    } catch (error) {
      alert(error.message);
    }
  }

  async function handleBulkApprove() {
    if (selectedListings.length === 0) return;
    if (!confirm(`Approve ${selectedListings.length} listings?`)) return;
    
    try {
      await apiFetch("/admin/listings/bulk/approve", {
        method: "PATCH",
        body: JSON.stringify({ ids: selectedListings }),
      });
      setSelectedListings([]);
      fetchListings();
    } catch (error) {
      alert(error.message);
    }
  }

  async function handleDeleteListing(listingId) {
    if (!confirm("Delete this listing? This cannot be undone.")) return;
    
    try {
      await apiFetch(`/admin/listings/${listingId}`, { method: "DELETE" });
      fetchListings();
    } catch (error) {
      alert(error.message);
    }
  }

  function toggleSelectAll() {
    if (selectedListings.length === listings.length) {
      setSelectedListings([]);
    } else {
      setSelectedListings(listings.map(l => l.id));
    }
  }

  function toggleSelectListing(id) {
    setSelectedListings(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  }

  return (
    <div className="space-y-6">
      {/* Filters & Actions */}
      <div className="bg-white rounded-xl shadow-soft p-4 border border-light-200">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex gap-4">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input min-w-[150px]"
            >
              <option value="">All Status</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="sold">Sold</option>
            </select>
            <button onClick={fetchListings} className="btn-outline">
              Refresh
            </button>
          </div>
          
          {selectedListings.length > 0 && (
            <button onClick={handleBulkApprove} className="btn-primary">
              Approve Selected ({selectedListings.length})
            </button>
          )}
        </div>
      </div>

      {/* Listings Table */}
      <div className="bg-white rounded-xl shadow-soft border border-light-200 overflow-hidden">
        {loading ? (
          <div className="text-center py-12">Loading listings...</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-light-100 border-b border-light-200">
                  <tr>
                    <th className="px-6 py-3">
                      <input
                        type="checkbox"
                        checked={selectedListings.length === listings.length && listings.length > 0}
                        onChange={toggleSelectAll}
                        className="rounded"
                      />
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-dark-600 uppercase">Listing</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-dark-600 uppercase">Price</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-dark-600 uppercase">Category</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-dark-600 uppercase">Location</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-dark-600 uppercase">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-dark-600 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-200">
                  {listings.map((listing) => (
                    <tr key={listing.id} className="hover:bg-light-50">
                      <td className="px-6 py-4">
                        <input
                          type="checkbox"
                          checked={selectedListings.includes(listing.id)}
                          onChange={() => toggleSelectListing(listing.id)}
                          className="rounded"
                        />
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-medium text-dark-800">{listing.title}</p>
                        <p className="text-xs text-dark-500">{listing.id.slice(-6)}</p>
                      </td>
                      <td className="px-6 py-4 font-semibold text-primary-600">
                        ETB {listing.price.toLocaleString()}
                      </td>
                      <td className="px-6 py-4">
                        <span className="capitalize">{listing.category}</span>
                        <span className="text-dark-400 text-sm block">{listing.purpose}</span>
                      </td>
                      <td className="px-6 py-4 text-sm">
                        {listing.location?.subcity || listing.location?.city || "—"}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`badge text-xs ${
                          listing.status === "approved" ? "badge-success" :
                          listing.status === "pending" ? "badge-warning" :
                          listing.status === "rejected" ? "badge-error" : "badge-neutral"
                        }`}>
                          {listing.status}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2">
                          {listing.status === "pending" && (
                            <>
                              <button
                                onClick={() => handleStatusUpdate(listing.id, "approve")}
                                className="text-success text-sm"
                                title="Approve"
                              >
                                ✓
                              </button>
                              <button
                                onClick={() => handleStatusUpdate(listing.id, "reject")}
                                className="text-error text-sm"
                                title="Reject"
                              >
                                ✗
                              </button>
                            </>
                          )}
                          {listing.status === "approved" && (
                            <button
                              onClick={() => handleStatusUpdate(listing.id, "sold")}
                              className="text-primary-600 text-sm"
                              title="Mark as Sold"
                            >
                              💰
                            </button>
                          )}
                          <button
                            onClick={() => handleDeleteListing(listing.id)}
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
    </div>
  );
}