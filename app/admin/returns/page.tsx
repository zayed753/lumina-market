'use client';

import { useEffect, useState } from 'react';
import { RotateCcw, CheckCircle, XCircle, Package } from 'lucide-react';

const STATUS_COLORS: Record<string, string> = {
  requested: 'bg-yellow-100 text-yellow-700',
  approved: 'bg-blue-100 text-blue-700',
  rejected: 'bg-red-100 text-red-700',
  received: 'bg-purple-100 text-purple-700',
  refunded: 'bg-green-100 text-green-700',
  closed: 'bg-gray-100 text-gray-600',
};

export default function AdminReturnsPage() {
  const [returns, setReturns] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [detailModal, setDetailModal] = useState<any | null>(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [notes, setNotes] = useState('');

  async function fetchReturns(page = 1, status = statusFilter) {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: '20' });
    if (status) params.set('status', status);
    const res = await fetch(`/api/admin/returns?${params}`);
    if (res.ok) {
      const data = await res.json();
      setReturns(data.returns ?? []);
      setPagination(data.pagination ?? { page: 1, totalPages: 1, total: 0 });
    }
    setLoading(false);
  }

  useEffect(() => { fetchReturns(); }, []);

  const doAction = async (id: string, status: string) => {
    setActionLoading(id + status);
    const body: any = { status };
    if (notes) body.notes = notes;
    if (refundAmount) body.refund_amount = parseFloat(refundAmount);
    await fetch(`/api/returns/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    setActionLoading(null);
    setDetailModal(null);
    setNotes('');
    setRefundAmount('');
    fetchReturns(pagination.page);
  };

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <RotateCcw className="w-6 h-6" /> Returns Management
        </h1>
        <p className="text-gray-500 text-sm mt-1">{pagination.total} total returns</p>
      </div>

      <div className="flex gap-2 mb-6 flex-wrap">
        {['', 'requested', 'approved', 'rejected', 'received', 'refunded', 'closed'].map((s) => (
          <button
            key={s}
            onClick={() => { setStatusFilter(s); fetchReturns(1, s); }}
            className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
              statusFilter === s ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
            }`}
          >
            {s ? s.charAt(0).toUpperCase() + s.slice(1) : 'All'}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-400">Loading...</div>
        ) : returns.length === 0 ? (
          <div className="p-12 text-center">
            <RotateCcw className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No returns found.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left px-6 py-3 text-gray-500 font-medium">Customer</th>
                <th className="text-left px-6 py-3 text-gray-500 font-medium">Order</th>
                <th className="text-left px-6 py-3 text-gray-500 font-medium">Reason</th>
                <th className="text-right px-6 py-3 text-gray-500 font-medium">Refund</th>
                <th className="text-center px-6 py-3 text-gray-500 font-medium">Status</th>
                <th className="text-center px-6 py-3 text-gray-500 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {returns.map((ret: any) => (
                <tr key={ret.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <p className="font-medium text-gray-900">{ret.profiles?.full_name ?? '—'}</p>
                    <p className="text-xs text-gray-400">{ret.profiles?.email}</p>
                  </td>
                  <td className="px-6 py-4 text-gray-700">#{ret.orders?.order_number ?? '—'}</td>
                  <td className="px-6 py-4 text-gray-600 max-w-xs">
                    <p className="line-clamp-2 text-sm">{ret.reason}</p>
                  </td>
                  <td className="px-6 py-4 text-right font-semibold text-gray-900">
                    {ret.refund_amount ? `$${ret.refund_amount.toFixed(2)}` : '—'}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${STATUS_COLORS[ret.status] ?? 'bg-gray-100 text-gray-600'}`}>
                      {ret.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        onClick={() => { setDetailModal(ret); setRefundAmount(ret.orders?.total_amount?.toString() ?? ''); }}
                        className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded"
                        title="Manage"
                      >
                        <Package className="w-4 h-4" />
                      </button>
                      {ret.status === 'requested' && (
                        <>
                          <button
                            onClick={() => doAction(ret.id, 'approved')}
                            disabled={actionLoading === ret.id + 'approved'}
                            className="p-1.5 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded"
                            title="Approve"
                          >
                            <CheckCircle className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => doAction(ret.id, 'rejected')}
                            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded"
                            title="Reject"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        </>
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
          <button onClick={() => fetchReturns(pagination.page - 1)} disabled={pagination.page <= 1} className="px-3 py-1.5 border border-gray-300 rounded text-sm disabled:opacity-40 hover:bg-gray-50">Previous</button>
          <span className="text-sm text-gray-500">Page {pagination.page} of {pagination.totalPages}</span>
          <button onClick={() => fetchReturns(pagination.page + 1)} disabled={pagination.page >= pagination.totalPages} className="px-3 py-1.5 border border-gray-300 rounded text-sm disabled:opacity-40 hover:bg-gray-50">Next</button>
        </div>
      )}

      {/* Detail/Action Modal */}
      {detailModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl">
            <h3 className="font-bold text-gray-900 mb-1">Manage Return</h3>
            <p className="text-sm text-gray-500 mb-4">Order #{detailModal.orders?.order_number}</p>

            <p className="text-sm font-medium text-gray-700 mb-1">Customer Reason:</p>
            <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg mb-4">{detailModal.reason}</p>

            <div className="space-y-3 mb-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Refund Amount ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Notes (optional)</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {['approved', 'received', 'refunded', 'rejected', 'closed'].map((status) => (
                <button
                  key={status}
                  onClick={() => doAction(detailModal.id, status)}
                  disabled={!!actionLoading}
                  className={`py-2 rounded-lg text-sm font-medium capitalize transition-colors ${
                    status === 'rejected' || status === 'closed'
                      ? 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      : status === 'refunded'
                      ? 'bg-green-600 text-white hover:bg-green-700'
                      : 'bg-indigo-600 text-white hover:bg-indigo-700'
                  } disabled:opacity-60`}
                >
                  Mark {status}
                </button>
              ))}
              <button onClick={() => setDetailModal(null)} className="py-2 rounded-lg text-sm font-medium border border-gray-300 text-gray-700 hover:bg-gray-50 col-span-2">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
