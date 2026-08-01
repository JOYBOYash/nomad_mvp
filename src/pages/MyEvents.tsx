import { Key, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { db } from '../lib/db';
import { Event } from '../types';
import { useAuth } from '../lib/AuthContext';
import { Card, CardContent } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Skeleton } from '../components/ui/Skeleton';
import { ArrowRight, Settings, Plus, Share2 } from 'lucide-react';
import { formatDate } from '../lib/utils';
import { motion } from 'motion/react';
import { Button } from '../components/ui/Button';
import { ShareModal } from '../components/common/ShareModal';

const EventCard = ({ event, manage = false, onShare }: { event: Event, manage?: boolean, key?: Key, onShare: (e: Event) => void }) => (
  <motion.div whileHover={{ y: -4 }} transition={{ duration: 0.2 }}>
    <Card className="h-[400px] flex flex-col border border-[#2A2A2A] hover:border-[#c9ff00]/40 transition-all duration-300 hover:shadow-[0_0_35px_rgba(201,255,0,0.03)] bg-[#131313] overflow-hidden rounded-2xl relative">
      <div className="absolute top-3.5 right-3.5 z-10">
        <button 
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); onShare(event); }} 
          className="w-9 h-9 bg-black/80 backdrop-blur-md border border-[#2A2A2A] rounded-full flex items-center justify-center text-zinc-200 hover:text-[#c9ff00] hover:border-[#c9ff00]/60 hover:bg-black active:scale-95 transition-all shadow-lg cursor-pointer"
          title="Share Event Pass"
        >
          <Share2 size={16} />
        </button>
      </div>
      {event.imageUrl ? (
        <div className="h-44 bg-zinc-900 overflow-hidden relative group shrink-0 border-b border-[#2A2A2A]">
          <img src={event.imageUrl} alt={event.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
          <div className="absolute top-4 left-4">
            <Badge variant="secondary" className="backdrop-blur-md bg-black/80 text-white border border-[#2A2A2A] px-2.5 py-1">
              {event.status}
            </Badge>
          </div>
        </div>
      ) : (
        <div className="h-44 bg-gradient-to-tr from-zinc-900 to-black flex items-center justify-center shrink-0 relative border-b border-[#2A2A2A]">
          <img src="https://www.dropbox.com/scl/fi/eez8in6tuf5mgf3b4scz1/Nomad.svg?rlkey=6x9d65a0tljcelq7n6gmiy9px&raw=1" alt="Nomad Logo" className="w-16 h-16 drop-shadow-md opacity-40 grayscale" />
          <div className="absolute top-4 left-4">
            <Badge variant="secondary" className="backdrop-blur-md bg-black/80 text-white border border-[#2A2A2A] px-2.5 py-1">
              {event.status}
            </Badge>
          </div>
        </div>
      )}
      <CardContent className="pt-5 flex-1 flex flex-col px-6 bg-transparent justify-between">
        <div className="space-y-2">
          <h3 className="font-sans font-bold text-lg leading-snug line-clamp-2 text-white hover:text-[#c9ff00] transition-colors">{event.name}</h3>
          <span className="text-xs font-semibold text-zinc-500 block shrink-0">Created {formatDate(event.createdAt)}</span>
        </div>

        <div className="flex-1 mt-4">
          <div className="flex items-center text-xs font-semibold text-zinc-400 bg-[#1A1A1A] border border-[#2A2A2A] px-3 py-2.5 rounded-xl w-fit">
            <span>{formatDate(event.startDate)} &rarr; {formatDate(event.endDate)}</span>
          </div>
        </div>

        <div className="mt-4 shrink-0">
          <Link to={manage ? `/events/${event.id}/manage` : `/events/${event.id}`}>
            <Button variant={manage ? "secondary" : "primary"} className="w-full group rounded-xl">
              {manage ? <Settings size={15} className="mr-2" /> : null}
              <span>{manage ? 'Manage Event' : 'Open Event'}</span>
              {!manage && <ArrowRight size={15} className="ml-2 group-hover:translate-x-1 transition-transform" />}
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  </motion.div>
);

export function MyEvents() {
  const { user } = useAuth();
  const [createdEvents, setCreatedEvents] = useState<Event[]>([]);
  const [joinedEvents, setJoinedEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [shareModalEvent, setShareModalEvent] = useState<Event | null>(null);

  useEffect(() => {
    let active = true;
    let unsubEvents: (() => void) | null = null;

    if (user) {
      setLoading(true);
      unsubEvents = db.subscribeToEvents(async (allEvents) => {
        if (!active) return;
        try {
          const userCreated = allEvents.filter(e => e.creatorId === user.id);
          const joined = await db.getJoinedEvents(user.id);
          if (active) {
            setCreatedEvents(userCreated);
            setJoinedEvents(joined);
            setLoading(false);
          }
        } catch (err) {
          console.warn("MyEvents real-time sync error:", err);
          if (active) setLoading(false);
        }
      });
    }

    return () => {
      active = false;
      if (unsubEvents) unsubEvents();
    };
  }, [user]);

  if (loading) {
    return (
      <div className="space-y-12">
        <section>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
             <div>
               <h2 className="text-2xl font-sans font-bold text-white">Created Events</h2>
               <p className="text-zinc-400 mt-1 text-sm">Events you host and manage.</p>
             </div>
             <Skeleton className="h-11 w-32 rounded-xl" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="h-[400px] flex flex-col bg-[#131313] border border-[#2A2A2A] rounded-2xl overflow-hidden shadow-sm">
                <Skeleton className="h-44 w-full rounded-none" />
                <CardContent className="flex-1 flex flex-col p-6 pt-5 gap-3">
                  <Skeleton className="h-7 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-10 w-full mt-4" />
                  <Skeleton className="h-10 w-full mt-auto" />
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
        <section>
          <div className="mb-8">
            <h2 className="text-2xl font-sans font-bold text-white">Joined Events</h2>
            <p className="text-zinc-400 mt-1 text-sm">Events you are participating in.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {[1, 2, 3].map((i) => (
              <Card key={`joined-${i}`} className="h-[400px] flex flex-col bg-[#131313] border border-[#2A2A2A] rounded-2xl overflow-hidden shadow-sm">
                <Skeleton className="h-44 w-full rounded-none" />
                <CardContent className="flex-1 flex flex-col p-6 pt-5 gap-3">
                  <Skeleton className="h-7 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-10 w-full mt-4" />
                  <Skeleton className="h-10 w-full mt-auto" />
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-12">
      <section>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-sans font-bold text-white">Created Events</h2>
            <p className="text-zinc-400 mt-1 text-sm">Events you host and manage.</p>
          </div>
          <Link to="/create-event" className="shrink-0 w-full sm:w-auto">
            <Button variant="primary" className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl w-full">
              <Plus size={16} />
              <span>Create New Event</span>
            </Button>
          </Link>
        </div>
        
        {createdEvents.length === 0 ? (
          <div className="bg-[#131313] rounded-2xl border border-dashed border-[#2A2A2A] p-12 text-center text-zinc-500 text-sm">
            You haven't created any events yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {createdEvents.map(e => <EventCard key={e.id} event={e} manage onShare={(evt) => setShareModalEvent(evt)} />)}
          </div>
        )}
      </section>

      <section>
        <div className="mb-8">
          <h2 className="text-2xl font-sans font-bold text-white">Joined Events</h2>
          <p className="text-zinc-400 mt-1 text-sm">Events you are participating in.</p>
        </div>

        {joinedEvents.length === 0 ? (
          <div className="bg-[#131313] rounded-2xl border border-dashed border-[#2A2A2A] p-12 text-center text-zinc-500 text-sm">
            You haven't joined any events yet. <Link to="/" className="text-[#c9ff00] font-bold hover:underline ml-1">Discover events</Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {joinedEvents.map(e => <EventCard key={e.id} event={e} onShare={(evt) => setShareModalEvent(evt)} />)}
          </div>
        )}
      </section>

      {shareModalEvent && (
        <ShareModal
          event={shareModalEvent}
          isOpen={!!shareModalEvent}
          onClose={() => setShareModalEvent(null)}
          currentUserDisplayName={user?.name}
        />
      )}
    </motion.div>
  );
}
