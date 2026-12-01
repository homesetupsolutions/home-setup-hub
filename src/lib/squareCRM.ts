import { supabase } from '@/integrations/supabase/client';

export interface SquareCustomer {
  id: string;
  given_name?: string;
  family_name?: string;
  email_address?: string;
  phone_number?: string;
  created_at?: string;
  updated_at?: string;
}

export interface SquareBooking {
  id: string;
  status: string;
  start_at: string;
  customer_id?: string;
  location_id?: string;
  appointment_segments?: Array<{
    duration_minutes: number;
    team_member_id?: string;
    service_variation_id?: string;
  }>;
  created_at?: string;
  updated_at?: string;
}

export interface SquarePayment {
  id: string;
  status: string;
  amount_money?: {
    amount: number;
    currency: string;
  };
  source_type?: string;
  customer_id?: string;
  created_at?: string;
  updated_at?: string;
  receipt_url?: string;
}

async function callSquareCRM<T>(action: string, params: Record<string, unknown> = {}): Promise<T> {
  let { data: { session } } = await supabase.auth.getSession();
  if (session && session.expires_at && session.expires_at * 1000 < Date.now() + 30_000) {
    const refreshed = await supabase.auth.refreshSession();
    session = refreshed.data.session;
  }
  if (!session?.access_token) {
    throw new Error('Not authenticated');
  }

  const { data, error } = await supabase.functions.invoke('square-crm', {
    body: { action, ...params },
    headers: { Authorization: `Bearer ${session.access_token}` },
  });

  if (error) {
    throw new Error(error.message);
  }

  if (data.error) {
    throw new Error(data.error);
  }

  return data as T;
}

export async function listCustomers(limit = 100, cursor?: string) {
  return callSquareCRM<{ customers: SquareCustomer[]; cursor?: string }>('list_customers', { limit, cursor });
}

export async function listCustomerPayments(customerId: string, limit = 100, cursor?: string) {
  return callSquareCRM<{ payments: SquarePayment[]; cursor?: string }>('list_customer_payments', { customerId, limit, cursor });
}

export async function getCustomer(customerId: string) {
  return callSquareCRM<{ customer: SquareCustomer }>('get_customer', { customerId });
}

export async function searchCustomers(query: string, limit = 50) {
  return callSquareCRM<{ customers: SquareCustomer[]; cursor?: string }>('search_customers', { query, limit });
}

export async function listBookings(limit = 50, cursor?: string, customerId?: string) {
  return callSquareCRM<{ bookings: SquareBooking[]; cursor?: string }>('list_bookings', { limit, cursor, customerId });
}

export async function getBooking(bookingId: string) {
  return callSquareCRM<{ booking: SquareBooking }>('get_booking', { bookingId });
}

export async function listPayments(limit = 50, cursor?: string) {
  return callSquareCRM<{ payments: SquarePayment[]; cursor?: string }>('list_payments', { limit, cursor });
}

export interface SquareCatalogItem {
  id: string;
  name: string;
  description?: string;
  category_id?: string;
  variations: Array<{
    id: string;
    name?: string;
    price?: number;
    currency?: string;
  }>;
  updated_at?: string;
}

export async function listCatalogItems(cursor?: string) {
  return callSquareCRM<{ items: SquareCatalogItem[]; cursor?: string }>('list_catalog_items', { cursor });
}

export interface MyTransactionsResult {
  payments: SquarePayment[];
  bookings: SquareBooking[];
  squareCustomer: { id: string; given_name?: string; family_name?: string } | null;
}

export async function getMyTransactions() {
  return callSquareCRM<MyTransactionsResult>('get_my_transactions', {});
}
