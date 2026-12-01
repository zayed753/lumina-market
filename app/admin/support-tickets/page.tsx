'use client';

import { useEffect, useState } from 'react';
import { MessageSquare, AlertCircle } from 'lucide-react';

const STATUS_COLORS: Record<string, string> = {
  open: 'bg-blue-100 text-blue-700',
  in_progress: 'bg-amber-100 text-amber-700',
  waiting_customer: 'bg-yellow-100 text-yellow-700',
  resolved: 'bg-green-100 text-green-700',
  closed: 'bg-gray-100 text-gray-600',
};

export default function AdminSupportPage() {
  const [tickets, setTickets] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  async function fetchTickets(page = 1, status = statusFilter) {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: '20' });
    if (status) params.set('status', status);
    const res = await fetch(`/api/admin/support-tickets?${params}`);
    if (res.ok) {
      const data = await res.json();
      setTickets(data.tickets ?? []);
      setPagination(data.pagination ?? { page: 1, totalPages: 1, total: 0 });
    }
    setLoading(false);
  }

  useEffect(() => { fetchTickets(); }, []);

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <MessageSquare className="w-6 h-6" /> Support Tickets
        </h1>
        <p className="text-gray-500 text-sm mt-1">{pagination.total} total tickets</p>
      </div>

      <div className="flex gap-2 mb-6 flex-wrap">
        {['', 'open', 'in_progress', 'waiting_customer', 'resolved', 'closed'].map((s) => (
          <button
            key={s}
            onClick={() => { setStatusFilter(s); fetchTickets(1, s); }}
            className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${statusFilter === s ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
              }`}
          >
            {s ? s.replace('_', ' ') : 'All'}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-400">Loading...</div>
        ) : tickets.length === 0 ? (
          <div className="p-12 text-center">
            <MessageSquare className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No support tickets.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left px-6 py-3 text-gray-500 font-medium">Customer</th>
                <th className="text-left px-6 py-3 text-gray-500 font-medium">Subject</th>
                <th className="text-center px-6 py-3 text-gray-500 font-medium">Priority</th>
                <th className="text-center px-6 py-3 text-gray-500 font-medium">Messages</th>
                <th className="text-center px-6 py-3 text-gray-500 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {tickets.map((ticket: any) => (
                <tr key={ticket.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <p className="font-medium text-gray-900">{ticket.profiles?.full_name ?? '—'}</p>
                    <p className="text-xs text-gray-400">{ticket.profiles?.email}</p>
                  </td>
                  <td className="px-6 py-4 text-gray-700">{ticket.subject}</td>
                  <td className="px-6 py-4 text-center">
                    <span
                      className={`inline-block w-2 h-2 rounded-full ${ticket.priority === 'urgent'
                          ? 'bg-red-500'
                          : ticket.priority === 'high'
                            ? 'bg-orange-500'
                            : ticket.priority === 'normal'
                              ? 'bg-blue-500'
                              : 'bg-gray-400'
                        }`}
                      title={ticket.priority}
                    />
                  </td>
                  <td className="px-6 py-4 text-center text-gray-600">
                    {ticket.ticket_messages?.[0]?.count ?? 0}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${STATUS_COLORS[ticket.status] ?? 'bg-gray-100 text-gray-600'}`}>
                      {ticket.status.replace('_', ' ')}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-6">
          <button onClick={() => fetchTickets(pagination.page - 1)} disabled={pagination.page <= 1} className="px-3 py-1.5 border border-gray-300 rounded text-sm disabled:opacity-40 hover:bg-gray-50">Previous</button>
          <span className="text-sm text-gray-500">Page {pagination.page} of {pagination.totalPages}</span>
          <button onClick={() => fetchTickets(pagination.page + 1)} disabled={pagination.page >= pagination.totalPages} className="px-3 py-1.5 border border-gray-300 rounded text-sm disabled:opacity-40 hover:bg-gray-50">Next</button>
        </div>
      )}
    </div>
  );
}
