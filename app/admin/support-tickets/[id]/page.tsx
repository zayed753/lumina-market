'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { MessageSquare, Clock, AlertCircle, Send, ChevronDown } from 'lucide-react';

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

export default function AdminSupportTicketDetailPage() {
  const params = useParams();
  const router = useRouter();
  const ticketId = params.id as string;

  const [ticket, setTicket] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [replying, setReplying] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [isInternalMessage, setIsInternalMessage] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!ticketId) return;
    fetchTicket();
  }, [ticketId]);

  async function fetchTicket() {
    try {
      setLoading(true);
      const res = await fetch(`/api/admin/support-tickets/${ticketId}`);
      if (!res.ok) {
        setError('Failed to load ticket');
        return;
      }
      const data = await res.json();
      setTicket(data.ticket);
      setMessages(data.messages ?? []);
      setNewStatus(data.ticket.status);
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
      const res = await fetch(`/api/admin/support-tickets/${ticketId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: replyText, is_internal: isInternalMessage }),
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

  async function handleStatusChange() {
    if (!newStatus || newStatus === ticket.status) return;

    try {
      const res = await fetch(`/api/admin/support-tickets/${ticketId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!res.ok) {
        setError('Failed to update status');
        return;
      }

      await fetchTicket();
    } catch (err) {
      setError('Error updating status');
    }
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-64 bg-gray-100 rounded-xl" />
          <div className="h-96 bg-gray-100 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8 text-center">
        <AlertCircle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
        <p className="text-gray-400 mb-4">Ticket not found</p>
        <Link href="/admin/support-tickets" className="text-indigo-600 hover:underline">
          Back to support tickets
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <Link
        href="/admin/support-tickets"
        className="text-indigo-600 hover:underline text-sm mb-4 inline-block"
      >
        ← Back to Support Tickets
      </Link>

      <div className="grid grid-cols-3 gap-6 mb-6">
        {/* Main Ticket Info */}
        <div className="col-span-2">
          <div
            className={`bg-white rounded-xl border-l-4 ${PRIORITY_COLORS[ticket.priority]} border border-gray-100 p-6 shadow-sm`}
          >
            <h1 className="text-2xl font-bold text-gray-900 mb-2">{ticket.subject}</h1>
            <p className="text-gray-600 mb-4">{ticket.description}</p>
            <div className="flex items-center gap-4 text-xs text-gray-500">
              <div className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                Created {new Date(ticket.created_at).toLocaleDateString()}
              </div>
              <div>Ticket ID: {ticket.id.slice(0, 8).toUpperCase()}</div>
              <div className="font-medium">
                Customer: {ticket.profiles?.full_name} ({ticket.profiles?.email})
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar Actions */}
        <div className="col-span-1 space-y-4">
          {/* Status */}
          <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
            <label className="block text-xs font-medium text-gray-700 mb-2">Status</label>
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 mb-2"
            >
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="waiting_customer">Waiting Customer</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
            {newStatus !== ticket.status && (
              <button
                onClick={handleStatusChange}
                className="w-full bg-indigo-600 text-white px-3 py-2 rounded-lg text-xs font-medium hover:bg-indigo-700 transition-colors"
              >
                Update Status
              </button>
            )}
            {newStatus === ticket.status && (
              <div className="text-xs text-gray-500 p-2 bg-gray-50 rounded">
                Current: {ticket.status.replace('_', ' ')}
              </div>
            )}
          </div>

          {/* Priority & Category */}
          <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
            <div className="text-xs space-y-2">
              <div>
                <span className="font-medium text-gray-700">Priority:</span>
                <span className="ml-2 text-gray-600 capitalize">{ticket.priority}</span>
              </div>
              {ticket.category && (
                <div>
                  <span className="font-medium text-gray-700">Category:</span>
                  <span className="ml-2 text-gray-600 capitalize">{ticket.category}</span>
                </div>
              )}
              <div>
                <span className="font-medium text-gray-700">Messages:</span>
                <span className="ml-2 text-gray-600">{messages.length}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Messages Thread */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden mb-6">
        <div className="p-4 border-b border-gray-100 bg-gray-50">
          <h3 className="font-semibold text-gray-900 flex items-center gap-2">
            <MessageSquare className="w-4 h-4" /> Conversation
          </h3>
        </div>

        <div className="divide-y divide-gray-100 max-h-96 overflow-y-auto">
          {messages.length === 0 ? (
            <div className="p-6 text-center text-gray-400 text-sm">
              No messages yet.
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div
                key={idx}
                className={`p-4 ${
                  msg.is_internal
                    ? 'bg-amber-50 border-l-4 border-amber-300'
                    : msg.is_customer
                    ? 'bg-white'
                    : 'bg-indigo-50'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-sm text-gray-900">
                        {msg.is_customer ? 'Customer' : 'Support'}
                      </span>
                      {msg.is_internal && (
                        <span className="text-xs bg-amber-200 text-amber-800 px-1.5 py-0.5 rounded font-medium">
                          Internal
                        </span>
                      )}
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
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none mb-3"
        />
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer">
              <input
                type="checkbox"
                checked={isInternalMessage}
                onChange={(e) => setIsInternalMessage(e.target.checked)}
                className="rounded border-gray-300"
              />
              <span>Internal note (not visible to customer)</span>
            </label>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-400">
              {replyText.length}/5000
            </span>
            <button
              onClick={handleReply}
              disabled={replying || !replyText.trim()}
              className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-60"
            >
              <Send className="w-3 h-3" />
              {replying ? 'Sending...' : 'Send'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
