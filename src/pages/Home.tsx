import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { db } from '../lib/db';
import { Event } from '../types';
import { useAuth } from '../lib/AuthContext';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Skeleton } from '../components/ui/Skeleton';
import { Calendar, Users, ArrowRight, Settings, Compass, Search, Bookmark, BookmarkPlus, Tag, Share2, MapPin, Flame } from 'lucide-react';
import { formatDate, calculateDistance } from '../lib/utils';
import { motion } from 'motion/react';
import { toast } from 'react-hot-toast';

export function Home() {
  const { user } = useAuth();
  const [events, setEvents] = useState<{ event: Event, hasJoined: boolean, isCreator: boolean, isBookmarked: boolean, joins: number }[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [showBookmarkedOnly, setShowBookmarkedOnly] = useState(false);
  const [location, setLocation] = useState<{lat: number, lng: number} | null>(null);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        (err) => console.log('Location denied', err)
      );
    }
  }, []);

  useEffect(() => {
    let active = true;
    const loadEvents = async () => {
      setLoading(true);
      try {
        const allEvents = await db.getEvents();
        const liveEvents = allEvents.filter(e => e.status === 'Live' || e.status === 'Upcoming');
        
        const mapped = await Promise.all(liveEvents.map(async e => {
          const hasJoined = await db.hasJoined(e.id, user!.id);
          const isBookmarked = await db.isBookmarked(e.id, user!.id);
          const isCreator = e.creatorId === user!.id;
          const stats = await db.getEventOverviewStats(e.id);
          return { event: e, hasJoined, isCreator, isBookmarked, joins: stats.participantsCount };
        }));
        if (active) setEvents(mapped);
      } finally {
        if (active) setLoading(false);
      }
    };
    if (user) loadEvents();
    return () => { active = false; };
  }, [user]);

  const joinEvent = async (id: string) => {
    if (navigator.vibrate) navigator.vibrate(50);
    await db.joinEvent(id, user!.id);
    const updated = await Promise.all(events.map(async e => {
      if (e.event.id === id) return { ...e, hasJoined: true };
      return e;
    }));
    setEvents(updated);
  };

  const toggleBookmark = async (id: string) => {
    if (navigator.vibrate) navigator.vibrate(50);
    const isNowBookmarked = await db.toggleBookmark(id, user!.id);
    setEvents(events.map(e => {
      if (e.event.id === id) return { ...e, isBookmarked: isNowBookmarked };
      return e;
    }));
    toast.success(isNowBookmarked ? 'Event Bookmarked' : 'Bookmark Removed');
  };

  const handleShare = (event: Event) => {
    if (navigator.vibrate) navigator.vibrate(50);
    const url = `${window.location.origin}/events/${event.id}`;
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

  const allCategories = ['Technology', 'Music', 'Sports', 'Art', 'Food & Drink', 'Networking', 'Other'];

  const filteredEvents = events.filter(e => {
    if (showBookmarkedOnly && !e.isBookmarked) return false;
    if (selectedCategory && e.event.category !== selectedCategory) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      if (!e.event.name.toLowerCase().includes(q) && 
          !e.event.description.toLowerCase().includes(q) &&
          !e.event.tags?.some(t => t.toLowerCase().includes(q))) {
        return false;
      }
    }
    return true;
  });

  const trendingEvents = [...events].sort((a, b) => b.joins - a.joins).slice(0, 3);
  
  const nearbyEvents = location 
    ? [...events].filter(e => e.event.lat && e.event.lng && calculateDistance(location.lat, location.lng, e.event.lat, e.event.lng) < 50)
    : [];

  const renderEventCard = (item: any, prefix: string) => {
    const { event, hasJoined, isCreator, isBookmarked, joins } = item;
    return (
      <motion.div key={`${prefix}-${event.id}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} whileHover={{ y: -4 }}>
        <Card className="h-[480px] flex flex-col border border-zinc-800/80 hover:border-brand-500/50 transition-all duration-300 hover:shadow-[0_0_30px_rgba(201,255,0,0.05)] shadow-xl bg-[#0c0c0c] overflow-hidden relative rounded-2xl">
          
          <div className="absolute top-4 right-4 z-10 flex flex-col gap-2">
            <button onClick={(e) => { e.preventDefault(); handleShare(event); }} className="w-10 h-10 bg-black/60 hover:bg-black/80 shadow border border-zinc-800/80 rounded-full flex items-center justify-center text-zinc-300 hover:text-brand-500 active:scale-95 transition-all">
              <Share2 size={18} />
            </button>
            <button onClick={(e) => { e.preventDefault(); toggleBookmark(event.id); }} className={`w-10 h-10 bg-black/60 hover:bg-black/80 shadow border border-zinc-800/80 rounded-full flex items-center justify-center active:scale-95 transition-all ${isBookmarked ? 'text-brand-500' : 'text-zinc-300 hover:text-brand-500'}`}>
              {isBookmarked ? <Bookmark size={18} className="fill-current text-brand-500" /> : <BookmarkPlus size={18} />}
            </button>
          </div>

          {event.imageUrl ? (
            <div className="h-56 bg-zinc-900 overflow-hidden relative group shrink-0">
              <img src={event.imageUrl} alt={event.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
              <div className="absolute top-4 left-4 flex flex-col gap-2">
                 <Badge variant={event.status === 'Live' ? 'success' : event.status === 'Upcoming' ? 'warning' : 'secondary'} className="shadow-sm backdrop-blur-md bg-black/75 text-white border border-zinc-800">{event.status}</Badge>
                 {joins > 0 && <Badge variant="secondary" className="shadow-sm backdrop-blur-md bg-black/75 text-white border border-zinc-800"><Users size={12} className="mr-1 inline text-brand-500" /> {joins}</Badge>}
              </div>
            </div>
          ) : (
            <div className="h-56 bg-gradient-to-tr from-brand-950/20 to-zinc-900 flex items-center justify-center shrink-0 relative">
              <img src="https://www.dropbox.com/scl/fi/eez8in6tuf5mgf3b4scz1/Nomad.svg?rlkey=6x9d65a0tljcelq7n6gmiy9px&raw=1" alt="Nomad Logo" className="w-16 h-16 drop-shadow-md opacity-75" />
              <div className="absolute top-4 left-4 flex flex-col gap-2">
                 <Badge variant={event.status === 'Live' ? 'success' : event.status === 'Upcoming' ? 'warning' : 'secondary'} className="shadow-sm backdrop-blur-md bg-black/75 text-white border border-zinc-800">{event.status}</Badge>
                 {joins > 0 && <Badge variant="secondary" className="shadow-sm backdrop-blur-md bg-black/75 text-white border border-zinc-800"><Users size={12} className="mr-1 inline text-brand-500" /> {joins}</Badge>}
              </div>
            </div>
          )}
          <CardContent className="flex-1 flex flex-col p-6">
            <div className="flex justify-between items-start mb-2">
              {event.category && (
                 <div className="text-xs font-semibold text-brand-500 tracking-wider uppercase flex items-center gap-1">
                    <Tag size={12} /> {event.category}
                 </div>
              )}
            </div>
            <h3 className="text-xl font-bold font-display leading-tight line-clamp-1 text-white">{event.name}</h3>
            <p className="text-zinc-400 text-sm line-clamp-2 mt-2 leading-relaxed flex-1">{event.description}</p>
            
            <div className="mt-4 space-y-2 text-sm text-zinc-400 shrink-0">
              {event.locationAddress && (
                 <div className="flex items-center space-x-2 text-zinc-400">
                    <MapPin size={14} className="text-brand-500 shrink-0" />
                    <span className="line-clamp-1">{event.locationAddress}</span>
                 </div>
              )}
              <div className="flex items-center space-x-2 bg-zinc-900/50 border border-zinc-800/30 p-2 rounded-xl">
                <Calendar size={15} className="text-brand-500" />
                <span className="font-medium text-white">{formatDate(event.startDate)}</span>
                <span className="text-zinc-600">&rarr;</span>
                <span className="font-medium text-white">{formatDate(event.endDate)}</span>
              </div>
            </div>
            <div className="mt-6 pt-4 border-t border-zinc-800/60 shrink-0">
              <Link to={`/events/${event.id}`} className="w-full">
                <Button variant={hasJoined || isCreator ? "secondary" : "primary"} className="w-full group rounded-full font-bold shadow-sm">
                  {isCreator ? <Settings size={16} className="mr-2" /> : null}
                  <span>{isCreator ? 'Manage Event' : (hasJoined ? 'Open Event' : 'View Details')}</span>
                  {!isCreator && <ArrowRight size={16} className="ml-2 group-hover:translate-x-1 transition-transform" />}
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    );
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-display font-bold text-white">Discover Events</h1>
        <p className="text-zinc-400 mt-2">Find and explore upcoming and live events to earn rewards.</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-4 bg-[#0c0c0c] border border-zinc-800 p-4 rounded-2xl shadow-xl">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search size={20} className="text-zinc-500" />
          </div>
          <input 
            type="text" 
            placeholder="Search events by name, description, or tags..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3 border-2 border-zinc-800 rounded-xl focus:outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 bg-zinc-900/30 hover:bg-zinc-900/50 focus:bg-zinc-950 transition-all text-white font-medium placeholder:text-zinc-500 placeholder:font-normal"
          />
        </div>
        <div className="flex flex-row flex-wrap sm:flex-nowrap gap-3 items-center">
          <div className="relative flex-1 sm:flex-none sm:w-48">
            <select 
              value={selectedCategory} 
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full appearance-none px-4 py-3 border-2 border-zinc-800 rounded-xl focus:outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 bg-zinc-900/30 cursor-pointer font-medium text-zinc-300 transition-all hover:bg-zinc-900/50"
            >
              <option value="">All Categories</option>
              {allCategories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none text-zinc-500">
               <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
            </div>
          </div>
          
          <Button 
            variant={showBookmarkedOnly ? "primary" : "outline"} 
            onClick={() => {
              if (navigator.vibrate) navigator.vibrate(20);
              setShowBookmarkedOnly(!showBookmarkedOnly);
            }} 
            className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-3 border-2 rounded-xl h-[52px] ${showBookmarkedOnly ? 'border-brand-500 text-black bg-brand-500 hover:bg-brand-400' : 'border-zinc-800 text-zinc-400 bg-zinc-900/30 hover:bg-zinc-900 hover:border-zinc-700 hover:text-white'}`}
          >
            <Bookmark size={20} className={showBookmarkedOnly ? "fill-current" : ""} /> 
            <span className="font-medium">Saved</span>
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(320px,1fr))] gap-8">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="h-[460px] flex flex-col bg-[#0c0c0c] border border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
              <Skeleton className="h-56 w-full rounded-none" />
              <CardContent className="flex-1 flex flex-col p-6">
                <Skeleton className="h-7 w-3/4 mb-4" />
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-2/3 mb-4" />
                <Skeleton className="h-10 w-full mt-auto" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <>
          {/* Top Sections: Nearby and Trending */}
          {!searchQuery && !selectedCategory && !showBookmarkedOnly && (
            <div className="space-y-12 mb-12">
              {location && nearbyEvents.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-6">
                    <MapPin className="text-brand-500" size={24} />
                    <h2 className="text-2xl font-display font-bold text-white">Events Nearby You</h2>
                  </div>
                  <div className="grid grid-cols-[repeat(auto-fill,minmax(320px,1fr))] gap-8">
                    {nearbyEvents.slice(0, 3).map(item => renderEventCard(item, 'nearby'))}
                  </div>
                </div>
              )}
              
              {trendingEvents.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-6">
                    <Flame className="text-brand-500" size={24} />
                    <h2 className="text-2xl font-display font-bold text-white">Trending Events</h2>
                  </div>
                  <div className="grid grid-cols-[repeat(auto-fill,minmax(320px,1fr))] gap-8">
                    {trendingEvents.map(item => renderEventCard(item, 'trending'))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* All Events / Filtered */}
          <div className="flex items-center gap-2 mb-6 mt-12">
            <h2 className="text-2xl font-display font-bold text-white">{searchQuery || selectedCategory || showBookmarkedOnly ? 'Search Results' : 'Explore All Events'}</h2>
          </div>
          
          {filteredEvents.length === 0 ? (
            <Card className="text-center py-16 bg-zinc-900/10 border-dashed border-2 border-zinc-800 rounded-2xl">
              <div className="text-zinc-600 mb-4 flex justify-center">
                <img src="https://www.dropbox.com/scl/fi/eez8in6tuf5mgf3b4scz1/Nomad.svg?rlkey=6x9d65a0tljcelq7n6gmiy9px&raw=1" alt="Nomad Logo" className="w-12 h-12 opacity-50 grayscale" />
              </div>
              <h3 className="text-lg font-medium text-white">No Events Found</h3>
              <p className="text-zinc-500 mt-1">Try adjusting your search criteria or explore other events.</p>
            </Card>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(320px,1fr))] gap-8">
              {filteredEvents.map((item) => renderEventCard(item, 'all'))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
