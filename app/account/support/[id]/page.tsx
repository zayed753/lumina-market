'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { MessageSquare, Clock, AlertCircle, Send } from 'lucide-react';

const STATUS_COLORS: Record<string, string> = {
  open: 'bg-blue-100 text-blue-700',
  in_progress: 'bg-amber-100 text-amber-700',
  waiting_customer: 'bg-yellow-100 text-yellow-700',
  resolved: 'bg-green-100 text-green-700',
  closed: 'bg-gray-100 text-gray-600',
};

const PRIORITY_COLORS: Record<string, string> = {
  low: 'border-l-gray-500',
  normal: 'border-l-blue-500',
  high: 'border-l-orange-500',
  urgent: 'border-l-red-500',
};

export default function SupportTicketDetailPage() {
  const params = useParams();
  const router = useRouter();
  const ticketId = params.id as string;

  const [ticket, setTicket] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [replying, setReplying] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!ticketId) return;
    fetchTicket();
  }, [ticketId]);

  async function fetchTicket() {
    try {
      setLoading(true);
      const res = await fetch(`/api/support-tickets/${ticketId}`);
      if (!res.ok) {
        setError('Failed to load ticket');
        return;
      }
      const data = await res.json();
      setTicket(data.ticket);
      setMessages(data.messages ?? []);
    } catch (err) {
      setError('Error loading ticket');
    } finally {
      setLoading(false);
    }
  }

  async function handleReply() {
    if (!replyText.trim()) return;

    setReplying(true);
    try {
      const res = await fetch(`/api/support-tickets/${ticketId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: replyText }),
      });

      if (!res.ok) {
        setError('Failed to send reply');
        return;
      }

      setReplyText('');
      await fetchTicket();
    } catch (err) {
      setError('Error sending reply');
    } finally {
      setReplying(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-64 bg-gray-100 rounded-xl" />
          <div className="h-96 bg-gray-100 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8 text-center">
        <AlertCircle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
        <p className="text-gray-400 mb-4">Ticket not found</p>
        <Link href="/account/support" className="text-indigo-600 hover:underline">
          Back to tickets
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      {/* Header */}
      <Link
        href="/account/support"
        className="text-indigo-600 hover:underline text-sm mb-4 inline-block"
      >
        ← Back to Support Tickets
      </Link>

      {/* Ticket Info Card */}
      <div className={`bg-white rounded-xl border-l-4 ${PRIORITY_COLORS[ticket.priority]} border border-gray-100 p-6 mb-6 shadow-sm`}>
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">{ticket.subject}</h1>
            <p className="text-gray-600 mb-3">{ticket.description}</p>
            <div className="flex items-center gap-4 text-xs text-gray-500">
              <div className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                Created {new Date(ticket.created_at).toLocaleDateString()}
              </div>
              <div>Ticket ID: {ticket.id.slice(0, 8).toUpperCase()}</div>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2 shrink-0">
            <span
              className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                STATUS_COLORS[ticket.status] ?? 'bg-gray-100 text-gray-600'
              }`}
            >
              {ticket.status.replace('_', ' ')}
            </span>
            <span className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full font-medium">
              Priority: {ticket.priority}
            </span>
            {ticket.category && (
              <span className="text-xs bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-full font-medium">
                {ticket.category}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Messages Thread */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden mb-6">
        <div className="p-4 border-b border-gray-100 bg-gray-50">
          <h3 className="font-semibold text-gray-900 flex items-center gap-2">
            <MessageSquare className="w-4 h-4" /> Conversation ({messages.length})
          </h3>
        </div>

        <div className="divide-y divide-gray-100 max-h-96 overflow-y-auto">
          {messages.length === 0 ? (
            <div className="p-6 text-center text-gray-400 text-sm">
              No messages yet. Send a reply to get started.
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div
                key={idx}
                className={`p-4 ${msg.is_customer ? 'bg-white' : 'bg-gray-50'}`}
              >
                <div className="flex items-start gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-sm text-gray-900">
                        {msg.is_customer ? 'You' : ticket.assigned_admin_name || 'Support'}
                      </span>
                      <span className="text-xs text-gray-400">
                        {new Date(msg.created_at).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-sm text-gray-700 whitespace-pre-wrap break-words">
                      {msg.message}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg p-3 mb-4">
          <AlertCircle className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}

      {/* Reply Form */}
      {ticket.status !== 'closed' && (
        <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
          <label className="block text-xs font-medium text-gray-700 mb-2">
            Add a reply
          </label>
          <textarea
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            maxLength={5000}
            rows={4}
            placeholder="Type your message here..."
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
          />
          <div className="flex items-center justify-between mt-3">
            <span className="text-xs text-gray-400">
              {replyText.length}/5000
            </span>
            <button
              onClick={handleReply}
              disabled={replying || !replyText.trim()}
              className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-60"
            >
              <Send className="w-3 h-3" />
              {replying ? 'Sending...' : 'Send Reply'}
            </button>
          </div>
        </div>
      )}

      {ticket.status === 'closed' && (
        <div className="text-center py-4 text-gray-500 text-sm">
          This ticket is closed. Contact support to reopen it.
        </div>
      )}
    </div>
  );
}
