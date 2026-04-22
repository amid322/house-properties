import { useState, useEffect } from "react";
import { apiFetch } from "../../lib/api";

export default function ReviewManagement() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [avgRating, setAvgRating] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    fetchReviews();
  }, [page]);

  async function fetchReviews() {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 20 });
      const data = await apiFetch(`/admin/reviews?${params}`);
      setReviews(data.reviews);
      setAvgRating(data.avgRating);
      setTotalPages(data.totalPages);
    } catch (error) {
      console.error("Failed to fetch reviews:", error);
    } finally {
      setLoading(false);
    }
  }

  async function handleDeleteReview(reviewId) {
    if (!confirm("Delete this review? This cannot be undone.")) return;
    
    try {
      await apiFetch(`/admin/reviews/${reviewId}`, { method: "DELETE" });
      fetchReviews();
    } catch (error) {
      alert(error.message);
    }
  }

  function renderStars(rating) {
    return "★".repeat(rating) + "☆".repeat(5 - rating);
  }

  return (
    <div className="space-y-6">
      {/* Average Rating Card */}
      <div className="bg-white rounded-xl shadow-soft p-6 border border-light-200">
        <div className="flex items-center gap-4">
          <div>
            <p className="text-dark-500 text-sm">Average Rating</p>
            <p className="text-4xl font-bold text-dark-800">{avgRating.toFixed(1)}</p>
          </div>
          <div className="text-3xl text-energy-400">
            {"★".repeat(Math.round(avgRating))}
          </div>
        </div>
      </div>

      {/* Reviews Table */}
      <div className="bg-white rounded-xl shadow-soft border border-light-200 overflow-hidden">
        {loading ? (
          <div className="text-center py-12">Loading reviews...</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-light-100 border-b border-light-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-dark-600 uppercase">User</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-dark-600 uppercase">Rating</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-dark-600 uppercase">Comment</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-dark-600 uppercase">Listing</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-dark-600 uppercase">Date</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-dark-600 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-200">
                  {reviews.map((review) => (
                    <tr key={review.id} className="hover:bg-light-50">
                      <td className="px-6 py-4">
                        <p className="font-medium text-dark-800">{review.userName || "Anonymous"}</p>
                        <p className="text-xs text-dark-500">{review.userId?.slice(-8)}</p>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-energy-500 text-lg">
                          {renderStars(review.rating)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm text-dark-600 max-w-xs">
                          {review.comment || <span className="text-dark-400 italic">No comment</span>}
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        {review.listingId ? (
                          <a 
                            href={`/listings/${review.listingId}`}
                            target="_blank"
                            className="text-primary-600 hover:underline text-sm"
                          >
                            View Listing
                          </a>
                        ) : (
                          <span className="text-dark-400">—</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-dark-500">
                        {new Date(review.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4">
                        <button
                          onClick={() => handleDeleteReview(review.id)}
                          className="text-error text-sm"
                          title="Delete Review"
                        >
                          🗑️
                        </button>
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