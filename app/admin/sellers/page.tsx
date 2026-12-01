'use client';

import { useEffect, useState } from 'react';
import { Store, CheckCircle, XCircle, AlertTriangle, Eye } from 'lucide-react';

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
  suspended: 'bg-gray-100 text-gray-600',
};

export default function AdminSellersPage() {
  const [sellers, setSellers] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [rejectModal, setRejectModal] = useState<{ id: string; name: string } | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  async function fetchSellers(page = 1, status = statusFilter) {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (status) params.set('status', status);
      const res = await fetch(`/api/admin/sellers?${params}`);
      if (res.ok) {
        const data = await res.json();
        setSellers(data.sellers ?? []);
        setPagination(data.pagination ?? { page: 1, totalPages: 1, total: 0 });
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchSellers(); }, []);

  const doAction = async (id: string, action: string, extra?: object) => {
    setActionLoading(id + action);
    try {
      const res = await fetch(`/api/admin/sellers/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...extra }),
      });
      if (res.ok) {
        fetchSellers(pagination.page);
      }
    } finally {
      setActionLoading(null);
    }
  };

  const handleStatusChange = (s: string) => {
    setStatusFilter(s);
    fetchSellers(1, s);
  };

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Store className="w-6 h-6" /> Seller Management
        </h1>
        <p className="text-gray-500 text-sm mt-1">{pagination.total} sellers total</p>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {['', 'pending', 'approved', 'rejected', 'suspended'].map((s) => (
          <button
            key={s}
            onClick={() => handleStatusChange(s)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
              statusFilter === s
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
            }`}
          >
            {s ? s.charAt(0).toUpperCase() + s.slice(1) : 'All'}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-400">Loading sellers...</div>
        ) : sellers.length === 0 ? (
          <div className="p-12 text-center">
            <Store className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No sellers found.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left px-6 py-3 text-gray-500 font-medium">Seller</th>
                <th className="text-left px-6 py-3 text-gray-500 font-medium">Business</th>
                <th className="text-right px-6 py-3 text-gray-500 font-medium">Commission</th>
                <th className="text-right px-6 py-3 text-gray-500 font-medium">Total Sales</th>
                <th className="text-center px-6 py-3 text-gray-500 font-medium">Status</th>
                <th className="text-center px-6 py-3 text-gray-500 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {sellers.map((seller: any) => (
                <tr key={seller.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <p className="font-medium text-gray-900">{seller.profiles?.full_name ?? '—'}</p>
                    <p className="text-gray-400 text-xs">{seller.profiles?.email}</p>
                  </td>
                  <td className="px-6 py-4">
                    <p className="font-medium text-gray-800">{seller.business_name}</p>
                    <p className="text-gray-400 text-xs">/{seller.slug}</p>
                  </td>
                  <td className="px-6 py-4 text-right text-gray-700">{seller.commission_rate}%</td>
                  <td className="px-6 py-4 text-right font-semibold text-gray-900">
                    ${(seller.total_sales ?? 0).toFixed(2)}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${STATUS_COLORS[seller.status] ?? 'bg-gray-100 text-gray-600'}`}>
                      {seller.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-center gap-1">
                      <a
                        href={`/sellers/${seller.slug}`}
                        target="_blank"
                        className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded"
                        title="View Storefront"
                      >
                        <Eye className="w-4 h-4" />
                      </a>
                      {seller.status === 'pending' && (
                        <>
                          <button
                            onClick={() => doAction(seller.id, 'approve')}
                            disabled={actionLoading === seller.id + 'approve'}
                            className="p-1.5 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded"
                            title="Approve"
                          >
                            <CheckCircle className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setRejectModal({ id: seller.id, name: seller.business_name })}
                            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded"
                            title="Reject"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        </>
                      )}
                      {seller.status === 'approved' && (
                        <button
                          onClick={() => doAction(seller.id, 'suspend')}
                          className="p-1.5 text-gray-400 hover:text-orange-600 hover:bg-orange-50 rounded"
                          title="Suspend"
                        >
                          <AlertTriangle className="w-4 h-4" />
                        </button>
                      )}
                      {seller.status === 'suspended' && (
                        <button
                          onClick={() => doAction(seller.id, 'unsuspend')}
                          className="p-1.5 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded"
                          title="Unsuspend"
                        >
                          <CheckCircle className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-6">
          <button onClick={() => fetchSellers(pagination.page - 1)} disabled={pagination.page <= 1} className="px-3 py-1.5 border border-gray-300 rounded text-sm disabled:opacity-40 hover:bg-gray-50">Previous</button>
          <span className="text-sm text-gray-500">Page {pagination.page} of {pagination.totalPages}</span>
          <button onClick={() => fetchSellers(pagination.page + 1)} disabled={pagination.page >= pagination.totalPages} className="px-3 py-1.5 border border-gray-300 rounded text-sm disabled:opacity-40 hover:bg-gray-50">Next</button>
        </div>
      )}

      {/* Reject Modal */}
      {rejectModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl">
            <h3 className="font-bold text-gray-900 mb-2">Reject Application</h3>
            <p className="text-sm text-gray-500 mb-4">
              Rejecting <strong>{rejectModal.name}</strong>. Please provide a reason (optional):
            </p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={3}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none mb-4"
              placeholder="Reason for rejection..."
            />
            <div className="flex gap-2">
              <button
                onClick={() => { setRejectModal(null); setRejectReason(''); }}
                className="flex-1 border border-gray-300 text-gray-700 py-2 rounded-lg text-sm hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  doAction(rejectModal.id, 'reject', { rejection_reason: rejectReason });
                  setRejectModal(null);
                  setRejectReason('');
                }}
                className="flex-1 bg-red-600 text-white py-2 rounded-lg text-sm hover:bg-red-700"
              >
                Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
