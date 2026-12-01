'use client';

import { useEffect, useState } from 'react';
import { MessageCircle, Send, ChevronDown, ChevronUp } from 'lucide-react';
import { useDemo } from '@/components/demo/DemoProvider';

interface Question {
    id: string;
    question: string;
    answer: string | null;
    answered_at: string | null;
    created_at: string;
    profiles: { full_name: string } | null;
}

interface Props {
    productId: string;
}

export default function ProductQA({ productId }: Props) {
    const demo = useDemo();
    const [questions, setQuestions] = useState<Question[]>([]);
    const [loading, setLoading] = useState(true);
    const [expanded, setExpanded] = useState(false);
    const [newQuestion, setNewQuestion] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [submitMessage, setSubmitMessage] = useState('');

    useEffect(() => {
        fetch(`/api/products/${productId}/questions`)
            .then(r => r.json())
            .then(d => setQuestions(d.questions ?? []))
            .finally(() => setLoading(false));
    }, [productId]);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!newQuestion.trim()) return;
        setSubmitting(true);
        setSubmitMessage('');
        const res = await fetch(`/api/products/${productId}/questions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ question: newQuestion.trim() }),
        });
        if (res.ok) {
            setNewQuestion('');
            setSubmitMessage('Your question has been submitted and is pending review.');
        } else if (res.status === 401) {
            if (demo.isDemo) demo.requireAuth('Sign in to ask a question');
            else setSubmitMessage('Please sign in to ask a question.');
        } else {
            setSubmitMessage('Failed to submit question. Please try again.');
        }
        setSubmitting(false);
    }

    const visible = expanded ? questions : questions.slice(0, 3);

    return (
        <section className="mt-10 space-y-5">
            <div className="flex items-center gap-2">
                <MessageCircle className="w-5 h-5 text-indigo-500" />
                <h2 className="text-lg font-semibold text-gray-900">
                    Customer Questions {questions.length > 0 && `(${questions.length})`}
                </h2>
            </div>

            {loading ? (
                <p className="text-sm text-gray-400">Loading questions...</p>
            ) : questions.length === 0 ? (
                <p className="text-sm text-gray-500">No questions yet. Be the first to ask!</p>
            ) : (
                <div className="space-y-4">
                    {visible.map(q => (
                        <div key={q.id} className="rounded-xl border border-gray-200 bg-white p-4">
                            <p className="font-medium text-gray-800 text-sm">Q: {q.question}</p>
                            <p className="text-xs text-gray-400 mt-0.5">
                                Asked by {q.profiles?.full_name ?? 'Customer'} · {new Date(q.created_at).toLocaleDateString()}
                            </p>
                            {q.answer && (
                                <div className="mt-3 pl-3 border-l-2 border-indigo-300">
                                    <p className="text-sm text-gray-700">A: {q.answer}</p>
                                    {q.answered_at && (
                                        <p className="text-xs text-gray-400 mt-0.5">
                                            Answered {new Date(q.answered_at).toLocaleDateString()}
                                        </p>
                                    )}
                                </div>
                            )}
                            {!q.answer && (
                                <p className="mt-2 text-xs text-yellow-600 italic">Awaiting answer</p>
                            )}
                        </div>
                    ))}

                    {questions.length > 3 && (
                        <button
                            onClick={() => setExpanded(e => !e)}
                            className="flex items-center gap-1 text-sm text-indigo-600 hover:underline"
                        >
                            {expanded ? (
                                <><ChevronUp className="w-4 h-4" /> Show less</>
                            ) : (
                                <><ChevronDown className="w-4 h-4" /> Show all {questions.length} questions</>
                            )}
                        </button>
                    )}
                </div>
            )}

            {/* Ask question form */}
            <form onSubmit={handleSubmit} className="flex gap-3 mt-4">
                <input
                    type="text"
                    value={newQuestion}
                    onChange={e => setNewQuestion(e.target.value)}
                    placeholder="Ask a question about this product..."
                    maxLength={500}
                    className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                    type="submit"
                    disabled={submitting || !newQuestion.trim()}
                    className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 transition"
                >
                    <Send className="w-4 h-4" />
                    Ask
                </button>
            </form>
            {submitMessage && (
                <p className={`text-sm ${submitMessage.includes('sign in') || submitMessage.includes('Failed') ? 'text-red-600' : 'text-green-600'}`}>
                    {submitMessage}
                </p>
            )}
        </section>
    );
}
