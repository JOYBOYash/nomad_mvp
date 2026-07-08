import { useOutletContext, Link } from 'react-router-dom';
import { Event } from '@/src/types';
import { useAuth } from '@/src/lib/AuthContext';
import { useEffect, useState } from 'react';
import { db } from '@/src/lib/db';
import { Card, CardContent } from '@/src/components/ui/Card';
import { Target, Wallet as WalletIcon, Gift, Trophy, ShieldCheck, Settings, Users, Coins, CheckSquare, Share2, Bookmark, BookmarkPlus } from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { toast } from 'react-hot-toast';

export function Dashboard() {
  const { event, hasJoined, setHasJoined, isBanned } = useOutletContext<{ event: Event, hasJoined: boolean, isBanned: boolean, setHasJoined: any }>();
  const { user } = useAuth();
  
  const [balance, setBalance] = useState(0);
  const [rank, setRank] = useState<number | null>(null);

  const [participantsCount, setParticipantsCount] = useState(0);
  const [totalTokensEarned, setTotalTokensEarned] = useState(0);
  const [missionsCompletedCount, setMissionsCompletedCount] = useState(0);
  
  const [updates, setUpdates] = useState<any[]>([]);
  const [isBookmarked, setIsBookmarked] = useState(false);

  const isCreator = event.creatorId === user?.id;

  useEffect(() => {
    if (user && event) {
      if (isCreator) {
         db.getEventOverviewStats(event.id).then(stats => {
           setParticipantsCount(stats.participantsCount);
           setTotalTokensEarned(stats.totalTokensEarned);
           setMissionsCompletedCount(stats.missionsCompletedCount);
         });
      } else if (hasJoined) {
         db.getWallet(event.id, user.id).then(w => setBalance(w.balance));
         db.getLeaderboard(event.id).then(lb => {
           const myRank = lb.find(l => l.userId === user.id)?.rank;
           setRank(myRank || null);
         });
      }
      db.getEventUpdates(event.id).then(setUpdates);
      db.isBookmarked(event.id, user.id).then(setIsBookmarked);
    }
  }, [user, event, isCreator, hasJoined]);

  const handleJoin = async () => {
    if (navigator.vibrate) navigator.vibrate(50);
    if (event.status === 'Ended' || event.status === 'Canceled') return;
    if (user) {
      await db.joinEvent(event.id, user.id);
      setHasJoined(true);
    }
  };

  const toggleBookmark = async () => {
    if (navigator.vibrate) navigator.vibrate(50);
    const isNowBookmarked = await db.toggleBookmark(event.id, user!.id);
    setIsBookmarked(isNowBookmarked);
    toast.success(isNowBookmarked ? 'Event Bookmarked' : 'Bookmark Removed');
  };

  const handleShare = () => {
    if (navigator.vibrate) navigator.vibrate(50);
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({
        title: event.name,
        text: event.description,
        url: url
      }).catch(console.error);
    } else {
      navigator.clipboard.writeText(url);
      toast.success('Link copied to clipboard!');
    }
  };

  const cards = isCreator ? [
    { title: 'Total Participants', value: participantsCount.toString(), icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
    { title: 'Tokens Earned by Users', value: totalTokensEarned.toString(), icon: Coins, color: 'text-brand-600', bg: 'bg-brand-50' },
    { title: 'Missions Completed', value: missionsCompletedCount.toString(), icon: CheckSquare, color: 'text-green-600', bg: 'bg-green-50' },
  ] : [
    { title: 'My Tokens', value: hasJoined ? balance.toString() : '-', icon: WalletIcon, color: 'text-brand-600', bg: 'bg-brand-50' },
    { title: 'Leaderboard Rank', value: rank ? `#${rank}` : '-', icon: Trophy, color: 'text-amber-600', bg: 'bg-amber-50' },
  ];

  return (
    <div className="space-y-8">
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold text-slate-900">{event.name} Dashboard</h1>
            <p className="text-slate-500 mt-2">{event.description}</p>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" size="icon" onClick={handleShare} className="text-slate-600 shrink-0">
               <Share2 size={20} />
            </Button>
             <Button variant="outline" size="icon" onClick={toggleBookmark} className={`shrink-0 ${isBookmarked ? 'text-brand-600 border-brand-200 bg-brand-50' : 'text-slate-600'}`}>
               {isBookmarked ? <Bookmark size={20} className="fill-current" /> : <BookmarkPlus size={20} />}
            </Button>
            {!isCreator && !hasJoined && (
              <Button onClick={handleJoin} className={`shrink-0 ${isBanned ? 'bg-danger/10 text-danger border border-danger hover:bg-danger/20 hover:text-danger hover:border-danger' : ''}`} size="lg" disabled={event.status === 'Ended' || event.status === 'Canceled' || isBanned}>
                {isBanned ? 'Banned from Event' : event.status === 'Ended' || event.status === 'Canceled' ? 'Event Closed' : 'Join Event'}
              </Button>
            )}
            {!isCreator && hasJoined && (
              <Button variant="outline" onClick={async () => {
                if (navigator.vibrate) navigator.vibrate(50);
                if (window.confirm("Are you sure you want to leave this event? You will lose access to its missions and wallet balance.")) {
                  await db.leaveEvent(event.id, user!.id);
                  setHasJoined(false);
                  toast.success("You have left the event.");
                }
              }} className="shrink-0 text-danger hover:bg-danger/10 border-danger/20 hover:border-danger/30 text-sm">
                Leave Event
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className={`grid grid-cols-1 md:grid-cols-${isCreator ? '3' : '2'} gap-6`}>
        {cards.map(c => (
          <Card key={c.title} className="flex items-center p-6">
            <div className={`p-4 rounded-xl ${c.bg} ${c.color} mr-6`}>
              <c.icon size={32} />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">{c.title}</p>
              <h3 className="text-3xl font-display font-bold text-slate-900">{c.value}</h3>
            </div>
          </Card>
        ))}
      </div>

      <div className="space-y-6 mt-12 w-full pt-8 border-t border-slate-100">
         <div className="flex items-center justify-between mb-4">
           <h3 className="text-xl font-bold font-display text-slate-900">Event News & Updates</h3>
           <Link to={`/events/${event.id}/news`} className="text-sm font-medium text-brand-600 hover:text-brand-700">View All</Link>
         </div>
         {updates.length === 0 ? (
           <p className="text-slate-500 text-sm">No updates yet.</p>
         ) : (
           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 w-full">
             {updates.slice(0, 6).map(u => (
               <Card key={u.id} className="p-5 border border-slate-200 shadow-sm relative overflow-hidden group">
                 <div className="absolute top-0 left-0 w-1 h-full bg-brand-500 rounded-l-md"></div>
                 <h4 className="font-semibold text-slate-900 text-base mb-2">{u.title}</h4>
                 <p className="text-slate-600 text-sm">{u.description}</p>
                 <span className="text-xs text-slate-400 mt-4 block">{new Date(u.createdAt).toLocaleDateString()}</span>
               </Card>
             ))}
           </div>
         )}
      </div>
    </div>
  );
}
