import { useState, useEffect } from "react";
import { apiFetch } from "../../lib/api";

export default function BotInteractions() {
  const [interactions, setInteractions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    fetchInteractions();
  }, [page]);

  async function fetchInteractions() {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 20 });
      const data = await apiFetch(`/admin/bot/interactions?${params}`);
      setInteractions(data.interactions);
      setTotalPages(data.totalPages);
    } catch (error) {
      console.error("Failed to fetch bot interactions:", error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Interactions List */}
      <div className="bg-white rounded-xl shadow-soft border border-light-200 overflow-hidden">
        {loading ? (
          <div className="text-center py-12">Loading bot interactions...</div>
        ) : (
          <>
            <div className="divide-y divide-light-200">
              {interactions.map((interaction) => (
                <div key={interaction.id} className="p-6 hover:bg-light-50">
                  <div 
                    className="cursor-pointer"
                    onClick={() => setExpandedId(expandedId === interaction.id ? null : interaction.id)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <span className="badge badge-primary text-xs">
                            {interaction.source}
                          </span>
                          {interaction.intent && (
                            <span className="badge badge-neutral text-xs">
                              {interaction.intent}
                            </span>
                          )}
                        </div>
                        <p className="text-dark-800 font-medium">
                          <span className="text-dark-400">User:</span> {interaction.userMessage}
                        </p>
                      </div>
                      <div className="text-sm text-dark-500 ml-4">
                        {new Date(interaction.createdAt).toLocaleString()}
                      </div>
                    </div>
                  </div>
                  
                  {expandedId === interaction.id && (
                    <div className="mt-4 pl-4 border-l-2 border-primary-300">
                      <p className="text-dark-600">
                        <span className="text-primary-600 font-medium">Bot:</span> {interaction.botResponse}
                      </p>
                      {interaction.userId && (
                        <p className="text-xs text-dark-400 mt-2">
                          User ID: {interaction.userId}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ))}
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