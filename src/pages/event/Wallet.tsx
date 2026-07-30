import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Event, TokenTransaction } from '@/src/types';
import { useAuth } from '@/src/lib/AuthContext';
import { db } from '@/src/lib/db';
import { Card, CardContent } from '@/src/components/ui/Card';
import { formatDate } from '@/src/lib/utils';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';

export function Wallet() {
  const { event } = useOutletContext<{ event: Event }>();
  const { user } = useAuth();
  
  const [balance, setBalance] = useState(0);
  const [transactions, setTransactions] = useState<TokenTransaction[]>([]);

  useEffect(() => {
    if (user) {
      db.getWallet(event.id, user.id).then(w => {
        setBalance(w.balance);
        setTransactions(w.transactions);
      });
    }
  }, [event.id, user]);

  return (
    <div className="space-y-8 max-w-3xl mx-auto">
      <div>
        <h1 className="text-3xl font-sans font-bold text-white">Wallet</h1>
        <p className="text-zinc-400 mt-2 text-sm">Manage your event tokens and transaction logs.</p>
      </div>

      <Card className="bg-[#131313] border border-[#2A2A2A] rounded-2xl relative overflow-hidden shadow-xl">
        <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-[#c9ff00] to-emerald-500"></div>
        <CardContent className="pt-10 text-center pb-10">
          <p className="text-zinc-500 font-bold uppercase tracking-wider text-xs mb-2">Available Balance</p>
          <div className="text-5xl font-sans font-bold text-[#c9ff00] drop-shadow-[0_0_15px_rgba(201,255,0,0.2)]">{balance} <span className="text-sm font-semibold text-zinc-500 uppercase tracking-widest ml-1">TKN</span></div>
        </CardContent>
      </Card>

      <section className="space-y-4">
        <h2 className="text-lg font-bold font-sans uppercase tracking-wider text-zinc-400">Transaction History</h2>
        {transactions.length === 0 ? (
          <div className="p-12 border border-dashed border-[#2A2A2A] rounded-2xl text-center text-zinc-500 font-sans">No transactions yet.</div>
        ) : (
          <div className="space-y-3">
            {transactions.map(t => (
              <Card key={t.id} className="bg-[#131313] border border-[#2A2A2A] rounded-2xl shadow-md overflow-hidden hover:border-[#2a2a2a] transition-all">
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className={`p-2.5 rounded-xl border ${t.type === 'Earned' ? 'bg-emerald-950/20 border-emerald-500/20 text-emerald-400' : 'bg-red-950/20 border-red-500/20 text-red-400'}`}>
                      {t.type === 'Earned' ? <ArrowUpRight size={18} /> : <ArrowDownRight size={18} />}
                    </div>
                    <div>
                      <p className="font-semibold text-white text-sm">{t.reason}</p>
                      <p className="text-xs text-zinc-500 mt-1">{formatDate(t.createdAt)}</p>
                    </div>
                  </div>
                  <div className={`font-bold font-sans text-base ${t.type === 'Earned' ? 'text-emerald-400' : 'text-red-400'}`}>
                    {t.type === 'Earned' ? '+' : '-'}{t.amount} TKN
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
