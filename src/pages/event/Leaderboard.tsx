import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Event } from '@/src/types';
import { useAuth } from '@/src/lib/AuthContext';
import { db } from '@/src/lib/db';
import { Trophy, Ban } from 'lucide-react';
import { motion } from 'motion/react';
import { Badge } from '@/src/components/ui/Badge';

export function Leaderboard() {
  const { event } = useOutletContext<{ event: Event }>();
  const { user } = useAuth();
  
  const [leaderboard, setLeaderboard] = useState<{userId: string, name: string, score: number, rank: number}[]>([]);
  const [bannedUsers, setBannedUsers] = useState<any[]>([]);

  useEffect(() => {
    db.getLeaderboard(event.id).then(setLeaderboard);
    db.getBannedUsers(event.id).then(setBannedUsers);
  }, [event.id]);

  return (
    <div className="space-y-8 max-w-3xl mx-auto">
      <div className="text-center">
        <Trophy size={48} className="mx-auto text-amber-500 mb-4 drop-shadow-[0_0_15px_rgba(245,158,11,0.3)] animate-bounce" />
        <h1 className="text-3xl font-sans font-bold text-white">Leaderboard</h1>
        <p className="text-zinc-400 mt-2 text-sm">Ranked by total tokens earned from missions.</p>
      </div>

      <div className="bg-[#131313] border border-[#2A2A2A] rounded-2xl overflow-hidden shadow-xl">
        {leaderboard.length === 0 ? (
          <div className="p-12 text-center text-zinc-500 font-sans">No participants have earned tokens yet.</div>
        ) : (
          <div className="divide-y divide-[#2A2A2A]">
            {leaderboard.map((u, i) => (
              <motion.div 
                initial={{ opacity: 0, x: -10 }} 
                animate={{ opacity: 1, x: 0 }} 
                transition={{ delay: i * 0.05 }}
                key={u.userId} 
                className={`flex items-center p-4 sm:p-6 transition-all duration-200 ${u.userId === user?.id ? 'bg-[#c9ff00]/10 border-l-4 border-[#c9ff00]' : 'hover:bg-[#1A1A1A]/30'}`}
              >
                <div className="w-8 font-bold font-sans text-zinc-500 shrink-0">
                  {u.rank <= 3 ? ['🥇','🥈','🥉'][u.rank-1] : `#${u.rank}`}
                </div>
                <div className="flex-1 px-4 flex items-center">
                  <div className="font-semibold text-white flex items-center gap-2">
                    {u.name}
                    {u.userId === user?.id && <span className="text-xs font-bold bg-[#c9ff00] text-black px-2 py-0.5 rounded-full ml-2 shadow-sm">You</span>}
                  </div>
                </div>
                <div className="font-bold text-[#c9ff00] font-sans shrink-0">
                  {u.score} <span className="text-zinc-500 text-xs font-semibold ml-1">TKN</span>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {bannedUsers.length > 0 && (
        <div className="mt-12">
          <div className="flex items-center space-x-2 text-red-500 mb-4">
            <Ban size={24} />
            <h2 className="text-xl font-bold font-sans text-white uppercase tracking-wider">Banned & Disqualified</h2>
          </div>
          <p className="text-zinc-400 mb-6 text-sm">The following participants have been permanently removed from this event for violating our community guidelines.</p>
          
          <div className="bg-red-950/10 border border-red-900/20 rounded-2xl overflow-hidden shadow-xl">
            <div className="divide-y divide-red-900/20">
              {bannedUsers.map((b) => (
                <div key={b.id} className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                   <div className="flex items-center space-x-4">
                      <div className="relative">
                         <img src={b.user?.avatarUrl} alt={b.user?.name} className="w-10 h-10 rounded-full border border-red-900/30 object-cover bg-zinc-900 grayscale opacity-40" />
                         <div className="absolute -bottom-1 -right-1 bg-zinc-950 rounded-full p-0.5 border border-red-500/20"><Ban size={12} className="text-red-500" /></div>
                      </div>
                      <div>
                        <div className="font-semibold text-zinc-500 line-through">
                          {b.user?.name}
                        </div>
                        <div className="text-xs text-red-400 mt-1 font-medium">Reason: {b.reason}</div>
                        <div className="text-[10px] text-zinc-500 mt-1">Disqualified on {new Date(b.createdAt).toLocaleDateString()}</div>
                      </div>
                   </div>
                   <Badge className="bg-red-950/30 text-red-400 border border-red-500/20 sm:ml-auto w-fit">Permanently Banned</Badge>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
