import { useState, useEffect } from "react";
import { apiFetch } from "../../lib/api";

export default function PaymentManagement() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [modeFilter, setModeFilter] = useState("");
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    fetchPayments();
  }, [page, statusFilter, modeFilter]);

  async function fetchPayments() {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page,
        limit: 20,
        ...(statusFilter && { status: statusFilter }),
        ...(modeFilter && { mode: modeFilter }),
      });
      const data = await apiFetch(`/admin/payments?${params}`);
      setPayments(data.payments);
      setTotalRevenue(data.totalRevenue);
      setTotalPages(data.totalPages);
    } catch (error) {
      console.error("Failed to fetch payments:", error);
    } finally {
      setLoading(false);
    }
  }

  function getStatusBadge(status) {
    const badges = {
      success: "badge-success",
      pending: "badge-warning",
      failed: "badge-error",
    };
    return badges[status] || "badge-neutral";
  }

  return (
    <div className="space-y-6">
      {/* Revenue Card */}
      <div className="bg-gradient-to-br from-primary-500 to-primary-600 rounded-xl shadow-soft p-6 text-white">
        <p className="text-white/80 text-sm">Total Revenue</p>
        <p className="text-4xl font-bold mt-2">ETB {totalRevenue.toLocaleString()}</p>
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
            <option value="success">Success</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
          </select>
          <select
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value)}
            className="input min-w-[150px]"
          >
            <option value="">All Modes</option>
            <option value="buy">Buy</option>
            <option value="book">Book</option>
          </select>
          <button onClick={fetchPayments} className="btn-primary">
            Filter
          </button>
        </div>
      </div>

      {/* Payments Table */}
      <div className="bg-white rounded-xl shadow-soft border border-light-200 overflow-hidden">
        {loading ? (
          <div className="text-center py-12">Loading payments...</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-light-100 border-b border-light-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-dark-600 uppercase">Transaction</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-dark-600 uppercase">User</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-dark-600 uppercase">Amount</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-dark-600 uppercase">Mode</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-dark-600 uppercase">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-dark-600 uppercase">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-200">
                  {payments.map((payment) => (
                    <tr key={payment.id} className="hover:bg-light-50">
                      <td className="px-6 py-4">
                        <p className="font-mono text-sm text-dark-600">{payment.txRef}</p>
                      </td>
                      <td className="px-6 py-4 text-sm">
                        {payment.userId?.slice(-8) || "—"}
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-semibold text-dark-800">
                          {payment.currency} {payment.amount.toLocaleString()}
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`badge text-xs ${
                          payment.mode === "buy" ? "badge-primary" : "badge-warning"
                        }`}>
                          {payment.mode}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`badge text-xs ${getStatusBadge(payment.status)}`}>
                          {payment.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-dark-500">
                        {new Date(payment.createdAt).toLocaleString()}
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