"use client";
import { useState, useEffect } from "react";
import { TableSkeleton } from "@/components/ui/Skeletons";

export default function InventoryManagement() {
  const [inventory, setInventory] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<any>({ show: false, item: null });
  const [qty, setQty] = useState(0);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [invRes, alertRes] = await Promise.all([
        fetch("/api/admin/inventory/alerts"),
        fetch("/api/admin/inventory/alerts?limit=5")
      ]);
      const invData = await invRes.json();
      const alertData = await alertRes.json();
      setInventory(invData.alerts || []);
      setAlerts(alertData.alerts || []);
    } catch (e) {
      setError("Failed to load inventory");
    } finally {
      setLoading(false);
    }
  };

  const handleAdjust = async () => {
    if (!modal.item || !reason) {
      setError("Reason required");
      return;
    }
    try {
      const res = await fetch("/api/admin/inventory/adjust", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inventoryId: modal.item.id, quantityChange: qty, reason }),
      });
      if (res.ok) {
        setModal({ show: false, item: null });
        setQty(0);
        setReason("");
        fetchData();
      } else {
        const data = await res.json();
        setError(data.error || "Failed");
      }
    } catch (e: any) {
      setError(e.message);
    }
  };

  const downloadCSV = async () => {
    const res = await fetch("/api/admin/inventory/reports?format=csv");
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `inventory-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
  };

  const getStatus = (item: any) => {
    if (item.quantity <= 0) return <span className="px-2 py-1 text-xs rounded-full bg-red-100 text-red-800">Out of Stock</span>;
    if (item.quantity <= item.low_stock_threshold) return <span className="px-2 py-1 text-xs rounded-full bg-yellow-100 text-yellow-800">Low Stock</span>;
    return <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-800">In Stock</span>;
  };

  if (loading) return <div className="p-8"><TableSkeleton rows={8} columns={6} /></div>;

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold mb-6">Inventory Management</h1>
      
      {alerts.length > 0 && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <h2 className="font-semibold text-red-800 mb-2">Low Stock Alerts ({alerts.length})</h2>
          {alerts.map(a => <div key={a.id} className="text-red-700">{a.product?.name} - Only {a.quantity} left</div>)}
        </div>
      )}

      {error && <div className="mb-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded">{error}</div>}

      <button onClick={downloadCSV} className="mb-6 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">Download CSV Report</button>

      <div className="bg-white shadow rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">SKU</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Stock</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Threshold</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {inventory.map(item => (
              <tr key={item.id}>
                <td className="px-6 py-4">
                  <div className="font-medium">{item.product?.name || "Unknown"}</div>
                  {item.variant && <div className="text-sm text-gray-500">{item.variant.name}</div>}
                </td>
                <td className="px-6 py-4 text-sm text-gray-500">{item.variant?.sku || item.product?.sku || "N/A"}</td>
                <td className="px-6 py-4 text-sm">{item.quantity}</td>
                <td className="px-6 py-4 text-sm text-gray-500">{item.low_stock_threshold}</td>
                <td className="px-6 py-4">{getStatus(item)}</td>
                <td className="px-6 py-4">
                  <button onClick={() => setModal({ show: true, item })} className="text-blue-600 hover:text-blue-900">Adjust</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modal.show && modal.item && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-xl font-bold mb-4">Adjust Stock</h3>
            <div className="mb-4">
              <p className="font-semibold">{modal.item.product?.name}</p>
              <p className="text-sm text-gray-600">Current: {modal.item.quantity}</p>
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">Quantity Change</label>
              <input type="number" value={qty} onChange={e => setQty(parseInt(e.target.value))} className="w-full border rounded px-3 py-2" placeholder="+10 or -5"/>
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">Reason *</label>
              <input type="text" value={reason} onChange={e => setReason(e.target.value)} className="w-full border rounded px-3 py-2" placeholder="Received shipment"/>
            </div>
            <div className="flex gap-2">
              <button onClick={handleAdjust} className="flex-1 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">Confirm</button>
              <button onClick={() => { setModal({ show: false, item: null }); setQty(0); setReason(""); setError(""); }} className="flex-1 bg-gray-300 px-4 py-2 rounded hover:bg-gray-400">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
