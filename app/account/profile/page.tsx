'use client';

import { useEffect, useState, useRef } from 'react';
import { User, Camera, Save, CheckCircle2, AlertTriangle, Trash2 } from 'lucide-react';
import { isDemoModeClient } from '@/lib/demo/isDemoMode';
import { createClient } from '@/lib/supabase/client';

interface Profile {
    full_name: string;
    email: string;
    phone: string;
    avatar_url: string | null;
}

export default function AccountProfilePage() {
    const [profile, setProfile] = useState<Profile>({ full_name: '', email: '', phone: '', avatar_url: null });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [error, setError] = useState('');
    const [uploadingAvatar, setUploadingAvatar] = useState(false);
    const [showDelete, setShowDelete] = useState(false);
    const [deleteConfirm, setDeleteConfirm] = useState('');
    const [deleting, setDeleting] = useState(false);
    const fileRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        fetch('/api/profile')
            .then(r => r.json())
            .then(d => {
                if (d.profile) {
                    setProfile({
                        full_name: d.profile.full_name ?? '',
                        email: d.profile.email ?? '',
                        phone: d.profile.phone ?? '',
                        avatar_url: d.profile.avatar_url ?? null,
                    });
                }
            })
            .finally(() => setLoading(false));
    }, []);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setError('');
        const res = await fetch('/api/profile', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fullName: profile.full_name, phone: profile.phone, avatarUrl: profile.avatar_url }),
        });
        const data = await res.json();
        setSaving(false);
        if (!res.ok) { setError(data.error); return; }
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
    };

    const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) { setError('Image must be under 2MB'); return; }

        setUploadingAvatar(true);
        setError('');
        try {
            if (isDemoModeClient()) {
                const dataUrl = await new Promise<string>((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = () => resolve(reader.result as string);
                    reader.onerror = () => reject(new Error('Could not read image'));
                    reader.readAsDataURL(file);
                });
                setProfile(p => ({ ...p, avatar_url: dataUrl }));
            } else {
                const supabase = createClient();
                const { data: { user } } = await supabase.auth.getUser();
                if (!user) throw new Error('Not authenticated');

                const ext = file.name.split('.').pop();
                const path = `avatars/${user.id}.${ext}`;

                const { error: uploadError } = await supabase.storage
                    .from('user-assets')
                    .upload(path, file, { upsert: true });

                if (uploadError) throw new Error(uploadError.message);

                const { data: urlData } = supabase.storage.from('user-assets').getPublicUrl(path);
                setProfile(p => ({ ...p, avatar_url: urlData.publicUrl }));
            }
        } catch (err: any) {
            setError(err.message);
        } finally {
            setUploadingAvatar(false);
        }
    };

    const handleDeleteAccount = async () => {
        if (deleteConfirm !== 'DELETE') return;
        setDeleting(true);
        const res = await fetch('/api/account/delete', { method: 'DELETE' });
        if (res.ok) {
            window.location.href = '/';
        } else {
            const d = await res.json();
            setError(d.error ?? 'Could not delete account');
            setDeleting(false);
        }
    };

    if (loading) {
        return <div className="max-w-2xl mx-auto px-4 py-10 text-gray-500">Loading profile...</div>;
    }

    return (
        <div className="max-w-2xl mx-auto px-4 py-10 space-y-8">
            <div className="flex items-center gap-3">
                <User className="w-7 h-7 text-indigo-600" />
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Edit Profile</h1>
                    <p className="text-sm text-gray-500">Update your personal information and avatar.</p>
                </div>
            </div>

            {error && (
                <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0" /> {error}
                </div>
            )}

            <form onSubmit={handleSave} className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm space-y-5">
                {/* Avatar */}
                <div className="flex items-center gap-4">
                    <div className="relative w-16 h-16 rounded-full bg-indigo-100 overflow-hidden flex items-center justify-center">
                        {profile.avatar_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={profile.avatar_url} alt={profile.full_name} className="w-full h-full object-cover" />
                        ) : (
                            <User className="w-8 h-8 text-indigo-400" />
                        )}
                        {uploadingAvatar && (
                            <div className="absolute inset-0 bg-black/30 flex items-center justify-center text-white text-xs">Uploading...</div>
                        )}
                    </div>
                    <div>
                        <button type="button" onClick={() => fileRef.current?.click()} className="flex items-center gap-1.5 text-sm text-indigo-600 hover:underline">
                            <Camera className="w-4 h-4" /> Change avatar
                        </button>
                        <p className="text-xs text-gray-400 mt-0.5">JPG, PNG up to 2MB</p>
                    </div>
                    <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleAvatarUpload} />
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="full_name">Full Name</label>
                    <input
                        id="full_name"
                        type="text"
                        value={profile.full_name}
                        onChange={e => setProfile(p => ({ ...p, full_name: e.target.value }))}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                    <input
                        type="email"
                        value={profile.email}
                        disabled
                        className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-400 cursor-not-allowed"
                    />
                    <p className="text-xs text-gray-400 mt-1">Email cannot be changed here. Contact support if you need to update it.</p>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="phone">Phone Number</label>
                    <input
                        id="phone"
                        type="tel"
                        value={profile.phone}
                        onChange={e => setProfile(p => ({ ...p, phone: e.target.value }))}
                        placeholder="+1 555 000 0000"
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                </div>

                <div className="flex items-center gap-3 pt-2">
                    <button type="submit" disabled={saving} className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50">
                        {saving ? 'Saving...' : <><Save className="w-4 h-4" /> Save Changes</>}
                    </button>
                    {saved && (
                        <span className="flex items-center gap-1.5 text-sm text-green-600">
                            <CheckCircle2 className="w-4 h-4" /> Saved!
                        </span>
                    )}
                </div>
            </form>

            {/* Delete Account */}
            <div className="rounded-2xl border border-red-200 bg-red-50 p-6 space-y-4">
                <div className="flex items-center gap-2 text-red-700">
                    <Trash2 className="w-5 h-5" />
                    <h2 className="font-semibold">Delete Account</h2>
                </div>
                <p className="text-sm text-red-600">
                    Permanently delete your account and all associated data. This action cannot be undone.
                    Your order history will be anonymised as required by GDPR.
                </p>
                {!showDelete ? (
                    <button
                        onClick={() => setShowDelete(true)}
                        className="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-100"
                    >
                        Request Account Deletion
                    </button>
                ) : (
                    <div className="space-y-3">
                        <p className="text-sm text-red-700 font-medium">Type <code>DELETE</code> to confirm:</p>
                        <input
                            type="text"
                            value={deleteConfirm}
                            onChange={e => setDeleteConfirm(e.target.value)}
                            placeholder="DELETE"
                            className="w-full rounded-lg border border-red-300 px-3 py-2 text-sm"
                        />
                        <div className="flex gap-2">
                            <button
                                onClick={handleDeleteAccount}
                                disabled={deleteConfirm !== 'DELETE' || deleting}
                                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-40"
                            >
                                {deleting ? 'Deleting...' : 'Permanently Delete Account'}
                            </button>
                            <button onClick={() => { setShowDelete(false); setDeleteConfirm(''); }} className="rounded-lg border px-4 py-2 text-sm text-gray-600">
                                Cancel
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
