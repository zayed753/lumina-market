import { createClient } from '@/lib/supabase/server';
import { requireAuth } from '@/lib/utils/auth';
import { NextResponse } from 'next/server';
import { z } from 'zod';

const MessageSchema = z.object({
  message: z.string().min(1).max(5000),
});

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  let user;
  try {
    user = await requireAuth();
  } catch {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const { id } = await params;
  const supabase = await createClient();

  const { data: ticket, error: ticketError } = await supabase
    .from('support_tickets')
    .select('*, profiles(full_name, email)')
    .eq('id', id)
    .single();

  if (!ticket || (ticket.user_id !== user.id)) {
    return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
  }

  const { data: messages, error: messagesError } = await supabase
    .from('ticket_messages')
    .select('*')
    .eq('ticket_id', id)
    .eq('is_internal', false)
    .order('created_at', { ascending: true });

  if (messagesError) return NextResponse.json({ error: messagesError.message }, { status: 500 });

  return NextResponse.json({ ticket, messages: messages ?? [] });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  let user;
  try {
    user = await requireAuth();
  } catch {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const { id } = await params;
  const body = await request.json();
  const parsed = MessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
  }

  const supabase = await createClient();

  const { data: ticket } = await supabase
    .from('support_tickets')
    .select('user_id')
    .eq('id', id)
    .single();

  if (!ticket || ticket.user_id !== user.id) {
    return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
  }

  const { data, error } = await supabase
    .from('ticket_messages')
    .insert({
      ticket_id: id,
      user_id: user.id,
      message: parsed.data.message,
      is_internal: false,
    } as any)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ message: data }, { status: 201 });
}
