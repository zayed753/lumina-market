'use client';

import { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, GripVertical, Eye, EyeOff } from 'lucide-react';

interface HeroSlide {
    id: string;
    title: string;
    subtitle: string | null;
    cta_label: string | null;
    cta_url: string | null;
    bg_color: string | null;
    image_url: string | null;
    display_order: number;
    is_active: boolean;
}

const EMPTY: Omit<HeroSlide, 'id' | 'display_order'> = {
    title: '',
    subtitle: '',
    cta_label: '',
    cta_url: '',
    bg_color: '',
    image_url: '',
    is_active: true,
};

export default function AdminHeroSlidesPage() {
    const [slides, setSlides] = useState<HeroSlide[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [editingId, setEditingId] = useState<string | null>(null);
    const [form, setForm] = useState(EMPTY);
    const [showForm, setShowForm] = useState(false);

    async function load() {
        setLoading(true);
        const res = await fetch('/api/admin/hero-slides');
        if (res.ok) setSlides(await res.json());
        setLoading(false);
    }

    useEffect(() => { load(); }, []);

    function startCreate() {
        setEditingId(null);
        setForm(EMPTY);
        setShowForm(true);
    }

    function startEdit(slide: HeroSlide) {
        setEditingId(slide.id);
        setForm({
            title: slide.title,
            subtitle: slide.subtitle ?? '',
            cta_label: slide.cta_label ?? '',
            cta_url: slide.cta_url ?? '',
            bg_color: slide.bg_color ?? '',
            image_url: slide.image_url ?? '',
            is_active: slide.is_active,
        });
        setShowForm(true);
    }

    async function handleSave() {
        if (!form.title.trim()) { setError('Title is required'); return; }
        setSaving(true);
        setError('');
        const payload = {
            ...form,
            subtitle: form.subtitle || null,
            cta_label: form.cta_label || null,
            cta_url: form.cta_url || null,
            bg_color: form.bg_color || null,
            image_url: form.image_url || null,
        };
        let res;
        if (editingId) {
            res = await fetch(`/api/admin/hero-slides/${editingId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
        } else {
            res = await fetch('/api/admin/hero-slides', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...payload, display_order: slides.length + 1 }),
            });
        }
        if (!res.ok) {
            const err = await res.json();
            setError(err.error?.toString() ?? 'Save failed');
        } else {
            setShowForm(false);
            await load();
        }
        setSaving(false);
    }

    async function toggleActive(slide: HeroSlide) {
        await fetch(`/api/admin/hero-slides/${slide.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ is_active: !slide.is_active }),
        });
        await load();
    }

    async function handleDelete(id: string) {
        if (!confirm('Delete this slide?')) return;
        await fetch(`/api/admin/hero-slides/${id}`, { method: 'DELETE' });
        await load();
    }

    return (
        <div className="p-6 max-w-4xl mx-auto">
            <div className="flex items-center justify-between mb-6">
                <h1 className="text-2xl font-bold">Hero Carousel Slides</h1>
                <button
                    onClick={startCreate}
                    className="flex items-center gap-2 bg-[#131921] text-white px-4 py-2 rounded hover:bg-[#232f3e]"
                >
                    <Plus className="w-4 h-4" /> Add Slide
                </button>
            </div>

            {loading ? (
                <p className="text-gray-500">Loading…</p>
            ) : (
                <div className="space-y-3">
                    {slides.length === 0 && (
                        <p className="text-gray-500 text-sm">No slides yet. Add your first slide.</p>
                    )}
                    {slides.map((slide) => (
                        <div
                            key={slide.id}
                            className={`flex items-center gap-3 bg-white border rounded p-4 shadow-sm ${!slide.is_active ? 'opacity-50' : ''
                                }`}
                        >
                            <GripVertical className="w-4 h-4 text-gray-400 flex-shrink-0" />
                            <div
                                className="w-12 h-8 rounded flex-shrink-0 border"
                                style={{ background: slide.bg_color ?? '#e3e6e6' }}
                            />
                            <div className="flex-1 min-w-0">
                                <p className="font-semibold truncate">{slide.title}</p>
                                {slide.subtitle && (
                                    <p className="text-sm text-gray-500 truncate">{slide.subtitle}</p>
                                )}
                            </div>
                            <span className="text-xs text-gray-400">Order: {slide.display_order}</span>
                            <button onClick={() => toggleActive(slide)} title={slide.is_active ? 'Deactivate' : 'Activate'}>
                                {slide.is_active ? (
                                    <Eye className="w-4 h-4 text-green-600" />
                                ) : (
                                    <EyeOff className="w-4 h-4 text-gray-400" />
                                )}
                            </button>
                            <button onClick={() => startEdit(slide)} title="Edit">
                                <Pencil className="w-4 h-4 text-blue-600" />
                            </button>
                            <button onClick={() => handleDelete(slide.id)} title="Delete">
                                <Trash2 className="w-4 h-4 text-red-500" />
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {/* Slide form modal */}
            {showForm && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-lg shadow-xl w-full max-w-lg p-6">
                        <h2 className="text-xl font-bold mb-4">{editingId ? 'Edit Slide' : 'New Slide'}</h2>
                        {error && <p className="text-red-600 text-sm mb-3">{error}</p>}
                        <div className="space-y-3">
                            <div>
                                <label className="text-sm font-medium">Title *</label>
                                <input
                                    value={form.title}
                                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                                    className="w-full border rounded px-3 py-2 mt-1 text-sm"
                                    placeholder="Explore Mother's Day deals"
                                />
                            </div>
                            <div>
                                <label className="text-sm font-medium">Subtitle</label>
                                <input
                                    value={form.subtitle ?? ''}
                                    onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                                    className="w-full border rounded px-3 py-2 mt-1 text-sm"
                                    placeholder="Find the perfect gift for Mom"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="text-sm font-medium">CTA Label</label>
                                    <input
                                        value={form.cta_label ?? ''}
                                        onChange={(e) => setForm({ ...form, cta_label: e.target.value })}
                                        className="w-full border rounded px-3 py-2 mt-1 text-sm"
                                        placeholder="Shop Now"
                                    />
                                </div>
                                <div>
                                    <label className="text-sm font-medium">CTA URL</label>
                                    <input
                                        value={form.cta_url ?? ''}
                                        onChange={(e) => setForm({ ...form, cta_url: e.target.value })}
                                        className="w-full border rounded px-3 py-2 mt-1 text-sm"
                                        placeholder="/products"
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="text-sm font-medium">Background (CSS color/gradient)</label>
                                    <input
                                        value={form.bg_color ?? ''}
                                        onChange={(e) => setForm({ ...form, bg_color: e.target.value })}
                                        className="w-full border rounded px-3 py-2 mt-1 text-sm"
                                        placeholder="linear-gradient(to right, #e8d5f5, #fce4ec)"
                                    />
                                </div>
                                <div>
                                    <label className="text-sm font-medium">Image URL (optional)</label>
                                    <input
                                        value={form.image_url ?? ''}
                                        onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                                        className="w-full border rounded px-3 py-2 mt-1 text-sm"
                                        placeholder="https://..."
                                    />
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <input
                                    type="checkbox"
                                    id="is_active"
                                    checked={form.is_active}
                                    onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                                    className="rounded"
                                />
                                <label htmlFor="is_active" className="text-sm">Active (visible on homepage)</label>
                            </div>
                        </div>
                        <div className="flex gap-3 mt-5 justify-end">
                            <button
                                onClick={() => setShowForm(false)}
                                className="px-4 py-2 border rounded text-sm"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleSave}
                                disabled={saving}
                                className="px-4 py-2 bg-[#131921] text-white rounded text-sm hover:bg-[#232f3e] disabled:opacity-50"
                            >
                                {saving ? 'Saving…' : 'Save'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
