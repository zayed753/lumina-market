import { createClient } from '@/lib/supabase/server';

export async function getUser() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  return user;
}

export async function getUserProfile(userId: string) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) throw error;

  return data;
}

export async function isAdmin(userId: string): Promise<boolean> {
  try {
    const profile = await getUserProfile(userId);
    return profile.role === 'admin';
  } catch {
    return false;
  }
}

export async function isSeller(userId: string): Promise<boolean> {
  try {
    const profile = await getUserProfile(userId);
    return profile.role === 'seller';
  } catch {
    return false;
  }
}

export async function isAdminOrSeller(userId: string): Promise<boolean> {
  try {
    const profile = await getUserProfile(userId);
    return profile.role === 'admin' || profile.role === 'seller';
  } catch {
    return false;
  }
}

export async function requireAuth() {
  const user = await getUser();

  if (!user) {
    throw new Error('Authentication required');
  }

  return user;
}

export async function requireAdmin() {
  const user = await requireAuth();
  const admin = await isAdmin(user.id);

  if (!admin) {
    throw new Error('Admin access required');
  }

  return user;
}

export async function requireSeller() {
  const user = await requireAuth();
  const seller = await isSeller(user.id);

  if (!seller) {
    throw new Error('Seller access required');
  }

  return user;
}

export async function requireAdminOrSeller() {
  const user = await requireAuth();
  const allowed = await isAdminOrSeller(user.id);

  if (!allowed) {
    throw new Error('Seller or admin access required');
  }

  return user;
}

export async function getSellerProfile(userId: string) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('seller_profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) throw error;

  return data;
}
