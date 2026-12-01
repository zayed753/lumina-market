"use client";
import { useState, useEffect } from "react";
import Link from "next/link";

export default function OrdersManagement() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: "", search: "" });
  const [statusModal, setStatusModal] = useState<any>({ show: false, order: null });
  const [newStatus, setNewStatus] = useState("");

  useEffect(() => {
    fetchOrders();
  }, [filters]);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.status) params.append("status", filters.status);
      if (filters.search) params.append("searchTerm", filters.search);
      const res = await fetch(`/api/admin/orders?${params}`);
      const data = await res.json();
      setOrders(data.orders || []);
    } catch (e) {
      console.error("Failed to fetch orders", e);
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async () => {
    if (!statusModal.order || !newStatus) return;
    try {
      const res = await fetch(`/api/admin/orders/${statusModal.order.id}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        setStatusModal({ show: false, order: null });
        setNewStatus("");
        fetchOrders();
      }
    } catch (e) {
      console.error("Failed to update status", e);
    }
  };

  const getStatusBadge = (status: string) => {
    const colors: any = {
      pending: "bg-yellow-100 text-yellow-800",
      confirmed: "bg-blue-100 text-blue-800",
      processing: "bg-purple-100 text-purple-800",
      shipped: "bg-indigo-100 text-indigo-800",
      delivered: "bg-green-100 text-green-800",
      cancelled: "bg-red-100 text-red-800",
      refunded: "bg-gray-100 text-gray-800",
    };
    return <span className={`px-2 py-1 text-xs rounded-full ${colors[status] || "bg-gray-100 text-gray-800"}`}>{status}</span>;
  };

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Order Management</h1>
        <Link href="/admin/dashboard" className="text-blue-600 hover:underline">← Back to Dashboard</Link>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow mb-6 flex gap-4">
        <select value={filters.status} onChange={e => setFilters({ ...filters, status: e.target.value })} className="border rounded px-3 py-2">
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="processing">Processing</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <input type="text" placeholder="Search orders..." value={filters.search} onChange={e => setFilters({ ...filters, search: e.target.value })} className="flex-1 border rounded px-3 py-2" />
      </div>

      {/* Orders Table */}
      {loading ? (
        <div className="text-center p-8">Loading orders...</div>
      ) : (
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Order ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Customer</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {orders.map(order => (
                <tr key={order.id}>
                  <td className="px-6 py-4 text-sm font-mono">{order.id.slice(0, 8)}...</td>
                  <td className="px-6 py-4">
                    <div className="text-sm font-medium">{order.customer?.full_name || "N/A"}</div>
                    <div className="text-sm text-gray-500">{order.customer?.email}</div>
                  </td>
                  <td className="px-6 py-4 text-sm font-semibold">${order.total.toFixed(2)}</td>
                  <td className="px-6 py-4">{getStatusBadge(order.status)}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">{new Date(order.created_at).toLocaleDateString()}</td>
                  <td className="px-6 py-4">
                    <button onClick={() => { setStatusModal({ show: true, order }); setNewStatus(order.status); }} className="text-blue-600 hover:text-blue-900">
                      Update Status
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Status Update Modal */}
      {statusModal.show && statusModal.order && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-xl font-bold mb-4">Update Order Status</h3>
            <div className="mb-4">
              <p className="text-sm text-gray-600">Order: {statusModal.order.id.slice(0, 8)}...</p>
              <p className="text-sm text-gray-600">Current: {statusModal.order.status}</p>
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">New Status</label>
              <select value={newStatus} onChange={e => setNewStatus(e.target.value)} className="w-full border rounded px-3 py-2">
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="processing">Processing</option>
                <option value="shipped">Shipped</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>
            <div className="flex gap-2">
              <button onClick={updateStatus} className="flex-1 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">Update</button>
              <button onClick={() => { setStatusModal({ show: false, order: null }); setNewStatus(""); }} className="flex-1 bg-gray-300 px-4 py-2 rounded hover:bg-gray-400">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
