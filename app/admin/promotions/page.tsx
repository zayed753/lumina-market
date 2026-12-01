'use client';

import { useEffect, useState, useCallback } from 'react';
import { Tag, Plus, Edit2, Trash2, Zap, X, Calendar } from 'lucide-react';

interface FlashSale {
    id: string;
    name: string;
    description: string | null;
    discount_type: 'percentage' | 'fixed';
    discount_value: number;
    starts_at: string;
    ends_at: string;
    is_active: boolean;
    max_uses: number | null;
    uses_count: number;
}

function toLocal(iso: string) {
    return new Date(iso).toISOString().slice(0, 16);
}

const initialForm: {
    name: string;
    description: string;
    discount_type: 'percentage' | 'fixed';
    discount_value: number;
    starts_at: string;
    ends_at: string;
    is_active: boolean;
    max_uses: string;
} = {
    name: '',
    description: '',
    discount_type: 'percentage',
    discount_value: 10,
    starts_at: '',
    ends_at: '',
    is_active: true,
    max_uses: '',
};

export default function AdminPromotionsPage() {
    const [sales, setSales] = useState<FlashSale[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState<FlashSale | null>(null);
    const [form, setForm] = useState(initialForm);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const load = useCallback(async () => {
        setLoading(true);
        const res = await fetch('/api/admin/flash-sales');
        const d = await res.json();
        setSales(d.flash_sales ?? []);
        setLoading(false);
    }, []);

    useEffect(() => { load(); }, [load]);

    function openCreate() {
        setEditing(null);
        setForm(initialForm);
        setShowForm(true);
    }

    function openEdit(s: FlashSale) {
        setEditing(s);
        setForm({
            name: s.name,
            description: s.description ?? '',
            discount_type: s.discount_type,
            discount_value: s.discount_value,
            starts_at: toLocal(s.starts_at),
            ends_at: toLocal(s.ends_at),
            is_active: s.is_active,
            max_uses: s.max_uses?.toString() ?? '',
        });
        setShowForm(true);
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setSaving(true);
        setError('');
        const body = {
            ...form,
            discount_value: Number(form.discount_value),
            starts_at: new Date(form.starts_at).toISOString(),
            ends_at: new Date(form.ends_at).toISOString(),
            max_uses: form.max_uses ? Number(form.max_uses) : undefined,
        };

        const url = editing ? `/api/admin/flash-sales/${editing.id}` : '/api/admin/flash-sales';
        const method = editing ? 'PATCH' : 'POST';

        const res = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });
        const d = await res.json();
        if (!res.ok) {
            setError(d.error?.message ?? d.error ?? 'Failed to save');
        } else {
            setShowForm(false);
            load();
        }
        setSaving(false);
    }

    async function handleDelete(id: string) {
        if (!confirm('Delete this flash sale?')) return;
        await fetch(`/api/admin/flash-sales/${id}`, { method: 'DELETE' });
        load();
    }

    async function toggleActive(s: FlashSale) {
        await fetch(`/api/admin/flash-sales/${s.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ is_active: !s.is_active }),
        });
        load();
    }

    const now = new Date();
    const isLive = (s: FlashSale) =>
        s.is_active && new Date(s.starts_at) <= now && new Date(s.ends_at) >= now;

    return (
        <div className="max-w-5xl mx-auto px-4 py-10 space-y-8">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <Zap className="w-7 h-7 text-indigo-600" />
                    <h1 className="text-2xl font-bold text-gray-900">Promotions & Flash Sales</h1>
                </div>
                <button
                    onClick={openCreate}
                    className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition"
                >
                    <Plus className="w-4 h-4" /> New Flash Sale
                </button>
            </div>

            {/* Flash sale form modal */}
            {showForm && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6">
                        <div className="flex items-center justify-between mb-5">
                            <h2 className="text-lg font-semibold">{editing ? 'Edit Flash Sale' : 'New Flash Sale'}</h2>
                            <button onClick={() => setShowForm(false)}><X className="w-5 h-5 text-gray-400 hover:text-gray-700" /></button>
                        </div>

                        {error && <p className="text-sm text-red-600 mb-3">{error}</p>}

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <input
                                required
                                placeholder="Sale name"
                                value={form.name}
                                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                            <textarea
                                placeholder="Description (optional)"
                                value={form.description}
                                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                                rows={2}
                                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs text-gray-500 mb-1">Discount Type</label>
                                    <select
                                        value={form.discount_type}
                                        onChange={e => setForm(f => ({ ...f, discount_type: e.target.value as any }))}
                                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    >
                                        <option value="percentage">Percentage (%)</option>
                                        <option value="fixed">Fixed ($)</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs text-gray-500 mb-1">
                                        Value {form.discount_type === 'percentage' ? '(%)' : '($)'}
                                    </label>
                                    <input
                                        type="number"
                                        required
                                        min={0.01}
                                        step={0.01}
                                        value={form.discount_value}
                                        onChange={e => setForm(f => ({ ...f, discount_value: parseFloat(e.target.value) }))}
                                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs text-gray-500 mb-1">Starts At</label>
                                    <input
                                        type="datetime-local"
                                        required
                                        value={form.starts_at}
                                        onChange={e => setForm(f => ({ ...f, starts_at: e.target.value }))}
                                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs text-gray-500 mb-1">Ends At</label>
                                    <input
                                        type="datetime-local"
                                        required
                                        value={form.ends_at}
                                        onChange={e => setForm(f => ({ ...f, ends_at: e.target.value }))}
                                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs text-gray-500 mb-1">Max Uses (optional)</label>
                                    <input
                                        type="number"
                                        min={1}
                                        placeholder="Unlimited"
                                        value={form.max_uses}
                                        onChange={e => setForm(f => ({ ...f, max_uses: e.target.value }))}
                                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    />
                                </div>
                                <div className="flex items-end pb-2">
                                    <label className="flex items-center gap-2 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={form.is_active}
                                            onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))}
                                            className="w-4 h-4 rounded accent-indigo-600"
                                        />
                                        <span className="text-sm text-gray-700">Active</span>
                                    </label>
                                </div>
                            </div>

                            <div className="flex justify-end gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setShowForm(false)}
                                    className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="bg-indigo-600 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 transition"
                                >
                                    {saving ? 'Saving...' : editing ? 'Update' : 'Create'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Flash sales list */}
            {loading ? (
                <p className="text-gray-500">Loading...</p>
            ) : sales.length === 0 ? (
                <div className="text-center py-16 text-gray-400">
                    <Tag className="w-12 h-12 mx-auto mb-3" />
                    <p>No flash sales yet. Create your first one!</p>
                </div>
            ) : (
                <div className="space-y-3">
                    {sales.map(s => (
                        <div
                            key={s.id}
                            className="rounded-xl border border-gray-200 bg-white p-5 flex items-center gap-4"
                        >
                            <div
                                className={`w-3 h-3 rounded-full flex-shrink-0 ${isLive(s) ? 'bg-green-400 animate-pulse' : s.is_active ? 'bg-yellow-400' : 'bg-gray-300'
                                    }`}
                            />
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                    <p className="font-semibold text-gray-900 truncate">{s.name}</p>
                                    {isLive(s) && (
                                        <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">
                                            LIVE
                                        </span>
                                    )}
                                </div>
                                <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                                    <span className="font-medium text-indigo-600">
                                        {s.discount_value}{s.discount_type === 'percentage' ? '%' : '$'} off
                                    </span>
                                    <span className="flex items-center gap-1">
                                        <Calendar className="w-3 h-3" />
                                        {new Date(s.starts_at).toLocaleDateString()} – {new Date(s.ends_at).toLocaleDateString()}
                                    </span>
                                    {s.max_uses && (
                                        <span>{s.uses_count}/{s.max_uses} uses</span>
                                    )}
                                </div>
                                {s.description && <p className="text-xs text-gray-400 mt-1 truncate">{s.description}</p>}
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                                <button
                                    onClick={() => toggleActive(s)}
                                    className={`text-xs px-3 py-1 rounded-full font-medium transition ${s.is_active
                                            ? 'bg-green-100 text-green-700 hover:bg-green-200'
                                            : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                                        }`}
                                >
                                    {s.is_active ? 'Active' : 'Inactive'}
                                </button>
                                <button
                                    onClick={() => openEdit(s)}
                                    className="p-2 text-gray-400 hover:text-indigo-600 rounded-lg hover:bg-indigo-50 transition"
                                >
                                    <Edit2 className="w-4 h-4" />
                                </button>
                                <button
                                    onClick={() => handleDelete(s.id)}
                                    className="p-2 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
