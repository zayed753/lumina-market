'use client';

import { useEffect, useState } from 'react';
import { Wallet, ArrowUpCircle, ArrowDownCircle, Clock } from 'lucide-react';

interface Transaction {
    id: string;
    amount: number;
    reason: string;
    order_id: string | null;
    created_at: string;
}

const reasonLabels: Record<string, string> = {
    return_refund: 'Return Refund',
    referral: 'Referral Bonus',
    manual: 'Manual Adjustment',
    order_payment: 'Order Payment',
    promotion: 'Promotion',
};

export default function StoreCreditPage() {
    const [balance, setBalance] = useState<number>(0);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        fetch('/api/store-credit')
            .then(r => r.json())
            .then(d => {
                if (d.error) setError(d.error);
                else {
                    setBalance(d.balance);
                    setTransactions(d.transactions);
                }
            })
            .catch(() => setError('Failed to load store credit'))
            .finally(() => setLoading(false));
    }, []);

    if (loading) {
        return <div className="max-w-2xl mx-auto px-4 py-10 text-gray-500">Loading...</div>;
    }

    return (
        <div className="max-w-2xl mx-auto px-4 py-10 space-y-8">
            <h1 className="text-2xl font-bold text-gray-900">Store Credit</h1>

            {/* Balance card */}
            <div className="rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-700 p-6 text-white">
                <div className="flex items-center gap-3 mb-4">
                    <Wallet className="w-7 h-7" />
                    <p className="text-sm font-medium opacity-80">Available Balance</p>
                </div>
                <p className="text-5xl font-bold">${balance.toFixed(2)}</p>
                <p className="text-sm mt-2 opacity-70">Store credit never expires unless stated otherwise.</p>
            </div>

            {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700">{error}</div>
            )}

            {/* Transaction history */}
            <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-100">
                    <h2 className="font-semibold text-gray-800">Transaction History</h2>
                </div>
                {transactions.length === 0 ? (
                    <div className="px-5 py-10 text-center text-gray-400">
                        <Clock className="w-10 h-10 mx-auto mb-3" />
                        <p>No transactions yet</p>
                    </div>
                ) : (
                    <ul className="divide-y divide-gray-100">
                        {transactions.map(tx => (
                            <li key={tx.id} className="px-5 py-4 flex items-center gap-4">
                                <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${tx.amount > 0 ? 'bg-green-100' : 'bg-red-100'
                                    }`}>
                                    {tx.amount > 0
                                        ? <ArrowUpCircle className="w-5 h-5 text-green-600" />
                                        : <ArrowDownCircle className="w-5 h-5 text-red-500" />}
                                </div>
                                <div className="flex-1">
                                    <p className="text-sm font-medium text-gray-800">
                                        {reasonLabels[tx.reason] ?? tx.reason}
                                    </p>
                                    {tx.order_id && (
                                        <p className="text-xs text-gray-400 mt-0.5">Order #{tx.order_id.slice(0, 8)}</p>
                                    )}
                                </div>
                                <div className="text-right">
                                    <p className={`font-semibold ${tx.amount > 0 ? 'text-green-600' : 'text-red-500'}`}>
                                        {tx.amount > 0 ? '+' : ''}${tx.amount.toFixed(2)}
                                    </p>
                                    <p className="text-xs text-gray-400">
                                        {new Date(tx.created_at).toLocaleDateString()}
                                    </p>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            <p className="text-xs text-gray-400 text-center">
                Store credits are applied automatically at checkout or can be selected during payment.
            </p>
        </div>
    );
}
