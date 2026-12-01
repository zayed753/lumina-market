export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      [key: string]: {
        Row: Record<string, any>
        Insert: Record<string, any>
        Update: Record<string, any>
        Relationships: Array<{
          foreignKeyName: string
          columns: string[]
          referencedRelation: string
          referencedColumns: string[]
        }>
      }
      profiles: {
        Row: {
          id: string
          email: string
          full_name: string | null
          avatar_url: string | null
          phone: string | null
          role: 'customer' | 'admin' | 'seller'
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          full_name?: string | null
          avatar_url?: string | null
          phone?: string | null
          role?: 'customer' | 'admin' | 'seller'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string | null
          avatar_url?: string | null
          phone?: string | null
          role?: 'customer' | 'admin' | 'seller'
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      seller_profiles: {
        Row: {
          id: string
          business_name: string
          slug: string
          bio: string | null
          logo_url: string | null
          banner_url: string | null
          website_url: string | null
          tax_id: string | null
          bank_account_name: string | null
          bank_account_number: string | null
          bank_routing_number: string | null
          stripe_account_id: string | null
          commission_rate: number
          payout_schedule: 'daily' | 'weekly' | 'monthly' | 'manual'
          status: 'pending' | 'approved' | 'suspended' | 'rejected'
          rejection_reason: string | null
          approved_at: string | null
          approved_by: string | null
          total_sales: number
          total_payouts: number
          pending_balance: number
          rating: number
          review_count: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          business_name: string
          slug: string
          bio?: string | null
          logo_url?: string | null
          banner_url?: string | null
          website_url?: string | null
          tax_id?: string | null
          bank_account_name?: string | null
          bank_account_number?: string | null
          bank_routing_number?: string | null
          stripe_account_id?: string | null
          commission_rate?: number
          payout_schedule?: 'daily' | 'weekly' | 'monthly' | 'manual'
          status?: 'pending' | 'approved' | 'suspended' | 'rejected'
          rejection_reason?: string | null
          approved_at?: string | null
          approved_by?: string | null
          total_sales?: number
          total_payouts?: number
          pending_balance?: number
          rating?: number
          review_count?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          business_name?: string
          slug?: string
          bio?: string | null
          logo_url?: string | null
          banner_url?: string | null
          website_url?: string | null
          tax_id?: string | null
          bank_account_name?: string | null
          bank_account_number?: string | null
          bank_routing_number?: string | null
          stripe_account_id?: string | null
          commission_rate?: number
          payout_schedule?: 'daily' | 'weekly' | 'monthly' | 'manual'
          status?: 'pending' | 'approved' | 'suspended' | 'rejected'
          rejection_reason?: string | null
          approved_at?: string | null
          approved_by?: string | null
          total_sales?: number
          total_payouts?: number
          pending_balance?: number
          rating?: number
          review_count?: number
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'seller_profiles_id_fkey'
            columns: ['id']
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          }
        ]
      }
      seller_payouts: {
        Row: {
          id: string
          seller_id: string
          amount: number
          currency: string
          status: 'pending' | 'processing' | 'paid' | 'failed'
          payout_method: 'stripe' | 'bank_transfer' | 'manual'
          stripe_payout_id: string | null
          notes: string | null
          period_start: string | null
          period_end: string | null
          paid_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          seller_id: string
          amount: number
          currency?: string
          status?: 'pending' | 'processing' | 'paid' | 'failed'
          payout_method?: 'stripe' | 'bank_transfer' | 'manual'
          stripe_payout_id?: string | null
          notes?: string | null
          period_start?: string | null
          period_end?: string | null
          paid_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          seller_id?: string
          amount?: number
          currency?: string
          status?: 'pending' | 'processing' | 'paid' | 'failed'
          payout_method?: 'stripe' | 'bank_transfer' | 'manual'
          stripe_payout_id?: string | null
          notes?: string | null
          period_start?: string | null
          period_end?: string | null
          paid_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'seller_payouts_seller_id_fkey'
            columns: ['seller_id']
            referencedRelation: 'seller_profiles'
            referencedColumns: ['id']
          }
        ]
      }
    }
    Views: {
      [key: string]: Record<string, any>
    }
    Functions: {
      [key: string]: {
        Args: Record<string, any>
        Returns: any
      }
    }
    Enums: {
      [key: string]: string
    }
    CompositeTypes: {
      [key: string]: Record<string, any>
    }
  }
}

// Convenience types
export type Profile = Database['public']['Tables']['profiles']['Row']
export type SellerProfile = Database['public']['Tables']['seller_profiles']['Row']
export type SellerPayout = Database['public']['Tables']['seller_payouts']['Row']
export type UserRole = Profile['role']
export type SellerStatus = SellerProfile['status']
