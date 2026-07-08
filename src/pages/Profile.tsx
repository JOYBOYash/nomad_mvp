import { useEffect, useState } from 'react';
import { useAuth } from '../lib/AuthContext';
import { db } from '../lib/db';
import { ParticipationBadge } from '../types';
import { Card, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { ShieldCheck, LogOut } from 'lucide-react';
import { motion } from 'motion/react';
import { formatDate } from '../lib/utils';
import { useNavigate } from 'react-router-dom';
import { usePopup } from '../components/ui/PopupSystem';

export function Profile() {
  const { user, logout } = useAuth();
  const { showPopup } = usePopup();
  const navigate = useNavigate();
  const [stats, setStats] = useState({ joinedCount: 0, createdCount: 0 });
  const [badges, setBadges] = useState<(ParticipationBadge & { eventName: string })[]>([]);

  useEffect(() => {
    if (user) {
      db.getParticipantStats(user.id).then(setStats);
      db.getBadges(user.id).then(setBadges);
    }
  }, [user]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const triggerLogoutConfirm = () => {
    showPopup({
      title: "Sign Out",
      message: "Are you sure you want to log out of your account?",
      type: "warning",
      confirmText: "Log Out",
      onConfirm: handleLogout
    });
  };

  if (!user) return null;

  return (
    <div className="max-w-4xl mx-auto space-y-12">
      <section className="flex flex-col md:flex-row items-center md:items-stretch gap-6">
        <Card className="flex-1 w-full bg-[#0c0c0c] border border-zinc-800 rounded-2xl">
          <CardContent className="p-8 flex flex-col md:flex-row items-center text-center md:text-left gap-6 bg-transparent">
            <img src={user.avatarUrl} alt={user.name} className="w-24 h-24 rounded-full border-4 border-zinc-950 object-cover" />
            <div className="flex-1">
              <h1 className="text-3xl font-display font-bold text-white">{user.name}</h1>
              <p className="text-zinc-400 mt-1">{user.email}</p>
              <div className="flex items-center justify-center md:justify-start gap-4 mt-4">
                <div className="px-3 py-1 bg-zinc-900 rounded-lg text-sm text-zinc-300"><span className="font-bold text-white">{stats.createdCount}</span> Hosted</div>
                <div className="px-3 py-1 bg-zinc-900 rounded-lg text-sm text-zinc-300"><span className="font-bold text-white">{stats.joinedCount}</span> Joined</div>
              </div>
            </div>
            <Button variant="outline" onClick={triggerLogoutConfirm} className="text-red-500 hover:text-white hover:bg-red-500/20 border-red-500/30 shrink-0">
               <LogOut size={16} className="mr-2" /> Logout
            </Button>
          </CardContent>
        </Card>
      </section>

      <section>
        <div>
          <h2 className="text-2xl font-display font-bold text-white">Badge Gallery</h2>
          <p className="text-zinc-400 mt-1">Verified credentials from events you've participated in.</p>
        </div>

        {badges.length === 0 ? (
          <div className="mt-6 p-8 border border-dashed border-zinc-800 rounded-2xl text-center text-zinc-500 bg-zinc-900/10">
            You haven't earned any event badges yet.
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {badges.map((b, i) => (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }} key={b.id}>
                <Card className="text-center p-6 bg-[#0c0c0c] text-white border-zinc-800 hover:border-brand-500/50 hover:shadow-[0_0_30px_rgba(201,255,0,0.05)] shadow-xl overflow-hidden relative group rounded-2xl">
                  <div className="absolute inset-0 bg-gradient-to-br from-brand-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                  <ShieldCheck size={48} className="mx-auto text-yellow-500 mb-4 relative z-10" />
                  <div className="relative z-10">
                    <h3 className="font-bold font-display leading-tight mb-2 text-white">{b.badgeTitle}</h3>
                    <p className="text-xs text-zinc-400 mb-4">{b.eventName}</p>
                    <div className="text-[10px] uppercase tracking-widest text-zinc-500">{formatDate(b.issueDate)}</div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
