import { useEffect, useState } from 'react';
import { Outlet, useParams, Link, useLocation } from 'react-router-dom';
import { db } from '@/src/lib/db';
import { Event } from '@/src/types';
import { useAuth } from '@/src/lib/AuthContext';
import { motion } from 'motion/react';
import { 
  LayoutDashboard, 
  Target, 
  Wallet as WalletIcon, 
  Gift, 
  Trophy, 
  ShieldCheck, 
  Settings, 
  Newspaper, 
  Share2, 
  Bookmark, 
  BookmarkPlus, 
  Users, 
  Activity, 
  Lock, 
  FileText, 
  Calendar,
  Bell,
  BellRing
} from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { Badge } from '../ui/Badge';
import { Skeleton } from '../ui/Skeleton';
import { Button } from '../ui/Button';
import { toast } from 'react-hot-toast';
import { RegistrationModal } from '../events/RegistrationModal';
import { ShareModal } from '../common/ShareModal';
import { reminderService } from '@/src/lib/reminderService';
import { offlineSyncService } from '@/src/lib/offlineSyncService';

export function EventLayout() {
  const { eventId } = useParams();
  const { user } = useAuth();
  const location = useLocation();
  const [event, setEvent] = useState<Event | null>(null);
  const [hasJoined, setHasJoined] = useState(false);
  const [isBanned, setIsBanned] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [isReminderSet, setIsReminderSet] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showRegModal, setShowRegModal] = useState(false);
  const [isCoordinator, setIsCoordinator] = useState(false);

  const loadEvent = async () => {
    if (eventId && user) {
      const e = await db.getEvent(eventId);
      setEvent(e || null);
    }
  };

  useEffect(() => {
    let active = true;
    let unsubEvent: (() => void) | null = null;

    if (eventId && user) {
      setLoading(true);

      // Subscribe to real-time event updates from Firestore
      unsubEvent = db.subscribeToEvent(eventId, (updatedEvent) => {
        if (active) {
          setEvent(updatedEvent);
          setLoading(false);
        }
      });

      const fetchRelated = async () => {
        try {
          const joined = await db.hasJoined(eventId, user.id);
          const banned = await db.checkIfBanned(eventId, user.id);
          const bookmarked = await db.isBookmarked(eventId, user.id);
          const coordinators = await db.getEventCoordinators(eventId);
          const acceptedCoord = coordinators.find(c => c.coordinator.userId === user.id && c.coordinator.status === 'Accepted');
          const hasReminder = reminderService.isReminderSet(eventId, user.id);
          
          // Parse and record referral visits
          const searchParams = new URLSearchParams(window.location.search);
          const refParam = searchParams.get('ref');
          if (refParam) {
            localStorage.setItem('nomad_referral_code', refParam);
            await db.incrementReferralVisits(refParam).catch(console.error);
          }

          if (active) {
            setHasJoined(joined);
            setIsBanned(banned);
            setIsBookmarked(bookmarked);
            setIsReminderSet(hasReminder);
            setIsCoordinator(!!acceptedCoord);
          }
        } catch (e) {
          console.warn("Failed to fetch event metadata:", e);
        }
      };

      fetchRelated();
    }

    return () => {
      active = false;
      if (unsubEvent) unsubEvent();
    };
  }, [eventId, user]);

  const [showShareModal, setShowShareModal] = useState(false);

  const handleShare = () => {
    if (!event) return;
    if (navigator.vibrate) navigator.vibrate(50);
    setShowShareModal(true);
  };

  const toggleBookmark = async () => {
    if (!user || !event) return;
    if (navigator.vibrate) navigator.vibrate(50);

    // If offline, use offline background sync service
    if (!navigator.onLine) {
      const nextState = !isBookmarked;
      setIsBookmarked(nextState);
      offlineSyncService.enqueue({
        type: 'TOGGLE_BOOKMARK',
        eventId: event.id,
        userId: user.id
      });
      toast.success(nextState ? 'Bookmark saved locally (Offline Mode)' : 'Bookmark removal queued');
      return;
    }

    try {
      const isNowBookmarked = await db.toggleBookmark(event.id, user.id);
      setIsBookmarked(isNowBookmarked);
      toast.success(isNowBookmarked ? 'Event Bookmarked' : 'Bookmark Removed');
    } catch (err) {
      const nextState = !isBookmarked;
      setIsBookmarked(nextState);
      offlineSyncService.enqueue({
        type: 'TOGGLE_BOOKMARK',
        eventId: event.id,
        userId: user.id
      });
      toast.success('Bookmark update queued for auto-sync');
    }
  };

  const handleToggleReminder = async () => {
    if (!user || !event) return;
    if (navigator.vibrate) navigator.vibrate(50);
    const active = await reminderService.toggleReminder(event, user.id);
    setIsReminderSet(active);
  };

  const handleJoin = async () => {
    if (!user || !event) return;
    if (navigator.vibrate) navigator.vibrate(50);
    if (event.status === 'Ended' || event.status === 'Canceled') return;
    setShowRegModal(true);
  };

  const handleLeave = async () => {
    if (!user || !event) return;
    if (navigator.vibrate) navigator.vibrate(50);
    if (window.confirm("Are you sure you want to leave this event? You will lose access to its missions and wallet balance.")) {
      await db.leaveEvent(event.id, user.id);
      setHasJoined(false);
      toast.success("You have left the event.");
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col lg:flex-row gap-8">
        <aside className="w-full lg:w-64 shrink-0 space-y-6">
          <div>
            <Skeleton className="h-8 w-3/4 mb-2" />
            <Skeleton className="h-6 w-20" />
          </div>
          <div className="flex flex-col space-y-2">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        </aside>
        <div className="flex-1 w-full space-y-8">
           <Skeleton className="h-[200px] w-full" />
           <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <Skeleton className="h-[150px] w-full" />
              <Skeleton className="h-[150px] w-full" />
           </div>
        </div>
      </div>
    );
  }

  if (!event) return <div className="p-8 text-center text-slate-500">Event Not Found</div>;

  const isCreator = event.creatorId === user?.id;
  const showWallet = !isCreator && hasJoined;

  const navItems = [
    { to: `/events/${eventId}`, label: 'Dashboard', icon: LayoutDashboard },
    { to: `/events/${eventId}/missions`, label: 'Missions', icon: Target },
  ];

  if (showWallet) {
    navItems.push({ to: `/events/${eventId}/wallet`, label: 'Wallet', icon: WalletIcon });
  }

  navItems.push({ to: `/events/${eventId}/rewards`, label: 'Rewards', icon: Gift });
  navItems.push({ to: `/events/${eventId}/leaderboard`, label: 'Leaderboard', icon: Trophy });
  navItems.push({ to: `/events/${eventId}/badge`, label: 'Badge', icon: ShieldCheck });
  navItems.push({ to: `/events/${eventId}/news`, label: 'News', icon: Newspaper });

  return (
    <div className="space-y-8">
      {/* 1. Universal Event Cover Banner */}
      <div className="relative rounded-3xl overflow-hidden h-52 md:h-64 border border-[#2A2A2A] shadow-xl group">
        {event.imageUrl ? (
          <img 
            src={event.imageUrl} 
            alt={event.name} 
            className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.01] transition-transform duration-700" 
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-zinc-800 to-zinc-950 flex items-center justify-center">
            <Users size={48} className="text-zinc-700" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-transparent"></div>
        
        {/* Info & CTA Overlay */}
        <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8 flex flex-col md:flex-row md:items-end justify-between gap-6 z-10">
          <div className="space-y-2 max-w-2xl text-left">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl md:text-4xl font-sans font-bold text-white drop-shadow-md leading-none">{event.name}</h1>
              
              {/* Highlighted Status with Icon */}
              <span className={cn(
                "flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold font-mono border shadow-md tracking-wider shrink-0",
                event.status === 'Live' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25' :
                event.status === 'Ended' ? 'bg-zinc-500/10 text-zinc-400 border-zinc-500/25' :
                event.status === 'Draft' ? 'bg-amber-500/10 text-amber-400 border-amber-500/25' :
                'bg-blue-500/10 text-blue-400 border-blue-500/25'
              )}>
                {event.status === 'Live' ? (
                  <Activity size={12} className="text-emerald-400 animate-pulse" />
                ) : event.status === 'Ended' ? (
                  <Lock size={12} className="text-zinc-400" />
                ) : event.status === 'Draft' ? (
                  <FileText size={12} className="text-amber-400" />
                ) : (
                  <Calendar size={12} className="text-blue-400" />
                )}
                {event.status?.toUpperCase() || 'UPCOMING'}
              </span>
            </div>
            {/* Description is placed below the title */}
            <p className="text-zinc-300 text-xs md:text-sm line-clamp-2 drop-shadow-sm leading-relaxed max-w-xl">{event.description}</p>
          </div>

          {/* Banner Action Buttons */}
          <div className="flex gap-2.5 shrink-0 self-start md:self-auto flex-wrap">
            {(isCreator || isCoordinator) && (
              <Link to={`/events/${event.id}/manage`} className="shrink-0">
                <Button className="shrink-0 bg-[#c9ff00] hover:bg-[#b1e500] text-black font-semibold text-xs h-10 px-4 rounded-xl flex items-center gap-1.5 shadow-md">
                  <Settings size={14} className="animate-spin-slow" />
                  <span>Manage Settings</span>
                </Button>
              </Link>
            )}
            <Button 
              variant="outline" 
              size="icon" 
              onClick={handleShare} 
              className="text-white bg-black/40 backdrop-blur-md border-[#2A2A2A] hover:bg-black/60 shrink-0 h-10 w-10 rounded-xl"
            >
              <Share2 size={18} />
            </Button>
            <Button 
              variant="outline" 
              size="icon" 
              onClick={toggleBookmark} 
              className={cn(
                "shrink-0 bg-black/40 backdrop-blur-md border-[#2A2A2A] h-10 w-10 rounded-xl",
                isBookmarked ? 'text-[#c9ff00] border-[#c9ff00]/30 bg-[#c9ff00]/20' : 'text-white hover:bg-black/60'
              )}
              title={isBookmarked ? "Remove Bookmark" : "Bookmark Event"}
            >
              {isBookmarked ? <Bookmark size={18} className="fill-current" /> : <BookmarkPlus size={18} />}
            </Button>
            <Button 
              variant="outline" 
              onClick={handleToggleReminder} 
              className={cn(
                "shrink-0 bg-black/40 backdrop-blur-md border-[#2A2A2A] h-10 px-3.5 rounded-xl flex items-center gap-2 text-xs font-semibold transition-all",
                isReminderSet ? 'text-[#c9ff00] border-[#c9ff00]/40 bg-[#c9ff00]/15' : 'text-zinc-300 hover:text-white hover:bg-black/60'
              )}
              title={isReminderSet ? "Reminder Enabled for this Event" : "Enable Remind Me Alerts"}
            >
              {isReminderSet ? (
                <>
                  <BellRing size={16} className="text-[#c9ff00]" />
                  <span className="hidden sm:inline">Reminding</span>
                </>
              ) : (
                <>
                  <Bell size={16} />
                  <span className="hidden sm:inline">Remind Me</span>
                </>
              )}
            </Button>
            {!isCreator && !hasJoined && (
              <Button 
                onClick={handleJoin} 
                className={cn(
                  "shrink-0 font-semibold text-xs h-10 px-4 rounded-xl",
                  isBanned ? 'bg-danger/10 text-danger border border-danger hover:bg-danger/20' : 'bg-[#c9ff00] hover:bg-[#b1e500] text-black'
                )} 
                disabled={event.status === 'Ended' || event.status === 'Canceled' || isBanned}
              >
                {isBanned ? 'Banned' : event.status === 'Ended' || event.status === 'Canceled' ? 'Closed' : 'Join Event'}
              </Button>
            )}
            {!isCreator && hasJoined && (
              <Button 
                variant="outline" 
                onClick={handleLeave}
                className="shrink-0 bg-black/40 backdrop-blur-md text-red-400 border-red-500/20 hover:border-red-500/40 hover:bg-red-500/10 text-xs font-semibold h-10 px-4 rounded-xl"
              >
                Leave Event
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* 2. Responsive Dual Layout Column */}
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Sidebar Navigation - keeps icons only and fits screen on mobile */}
        <aside className="w-full lg:w-64 shrink-0">
          <nav className="flex lg:flex-col gap-1.5 justify-center lg:justify-start flex-wrap lg:flex-nowrap pb-2 lg:pb-0">
            {navItems.map(item => {
              const Icon = item.icon;
              const active = location.pathname === item.to || (location.pathname === `/events/${eventId}` && item.to === `/events/${eventId}/`);
              return (
                <Link 
                  key={item.to} 
                  to={item.to} 
                  className={cn(
                    "flex items-center justify-center lg:justify-start space-x-0 lg:space-x-3 p-3 lg:px-4 lg:py-3.5 shrink-0 rounded-xl text-sm font-medium transition-all cursor-pointer active:scale-95 border border-transparent",
                    active ? "bg-brand-500/15 text-brand-500 shadow-[0_2px_10px_rgba(201,255,0,0.1)]" : "text-zinc-400 hover:bg-zinc-900/60 hover:text-white hover:border-zinc-800"
                  )} 
                  title={item.label}
                >
                  <Icon size={20} className={cn(active ? "text-brand-500" : "text-zinc-500")} />
                  <span className="hidden lg:inline whitespace-nowrap font-sans font-semibold tracking-wide">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </aside>

        {/* Main Content Area */}
        <div className="flex-1 min-w-0 min-h-[500px] pb-12">
          <motion.div
             key={location.pathname}
             initial={{ opacity: 0, y: 10 }}
             animate={{ opacity: 1, y: 0 }}
             transition={{ duration: 0.2 }}
          >
            <Outlet context={{ event, hasJoined, isBanned, setHasJoined, reloadEvent: loadEvent, isCoordinator }} />
          </motion.div>
        </div>
      </div>

      {showRegModal && event && user && (
        <RegistrationModal 
          event={event} 
          userId={user.id} 
          onClose={() => setShowRegModal(false)} 
          onSuccess={(status) => {
            if (status === 'Approved') {
              setHasJoined(true);
            }
            setShowRegModal(false);
            loadEvent();
          }} 
        />
      )}

      {showShareModal && event && (
        <ShareModal
          event={event}
          isOpen={showShareModal}
          onClose={() => setShowShareModal(false)}
          currentUserDisplayName={user?.name}
        />
      )}
    </div>
  );
}
