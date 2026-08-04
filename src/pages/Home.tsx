import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { db } from '../lib/db';
import { Event } from '../types';
import { useAuth } from '../lib/AuthContext';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Skeleton } from '../components/ui/Skeleton';
import { Calendar, Users, ArrowRight, Settings, Compass, Search, Bookmark, BookmarkPlus, Tag, Share2, MapPin, Flame, ChevronLeft, ChevronRight, X, ExternalLink, SlidersHorizontal } from 'lucide-react';
import { formatDate, calculateDistance } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'react-hot-toast';
import { RegistrationModal } from '../components/events/RegistrationModal';
import { ShareModal } from '../components/common/ShareModal';

function CarouselSkeleton() {
  return (
    <div className="relative -mx-5 sm:mx-0 h-[300px] sm:h-[380px] md:h-[420px] sm:rounded-3xl bg-[#131313]/60 border border-[#2A2A2A] overflow-hidden flex flex-col justify-end p-6 sm:p-10 md:p-12">
      <div className="max-w-2xl space-y-4">
        <div className="flex gap-2">
          <Skeleton className="h-6 w-24 rounded-md" />
          <Skeleton className="h-6 w-20 rounded-md" />
        </div>
        <Skeleton className="h-10 w-3/4 rounded-md" />
        <Skeleton className="h-12 w-full rounded-md" />
        <div className="flex justify-between items-center pt-2">
          <Skeleton className="h-8 w-32 rounded-md" />
          <Skeleton className="h-10 w-28 rounded-md" />
        </div>
      </div>
    </div>
  );
}

function EventCarousel({ events }: { events: any[] }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);

  const minSwipeDistance = 50;

  useEffect(() => {
    if (events.length <= 1 || isPaused) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % events.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [events.length, isPaused]);

  if (!events || events.length === 0) return null;

  const nextSlide = () => {
    setCurrentIndex((prev) => (prev + 1) % events.length);
  };

  const prevSlide = () => {
    setCurrentIndex((prev) => (prev - 1 + events.length) % events.length);
  };

  const onTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;
    if (isLeftSwipe) {
      nextSlide();
    } else if (isRightSwipe) {
      prevSlide();
    }
  };

  return (
    <div 
      className="relative -mx-5 sm:mx-0 overflow-hidden sm:rounded-3xl bg-[#131313] border-b sm:border border-[#2A2A2A] group"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
    >
      {/* Slides Container */}
      <div 
        className="flex transition-transform duration-500 ease-out"
        style={{ transform: `translateX(-${currentIndex * 100}%)` }}
      >
        {events.map((item, index) => {
          const { event, joins } = item;
          return (
            <div key={event.id} className="w-full shrink-0 relative h-[300px] sm:h-[380px] md:h-[420px]">
              {/* Cover Image or Gradient */}
              <div className="absolute inset-0 z-0">
                {event.imageUrl ? (
                  <>
                    <img 
                      src={event.imageUrl} 
                      alt={event.name} 
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/75 to-transparent"></div>
                    <div className="absolute inset-0 bg-gradient-to-r from-[#050505]/90 via-[#050505]/40 to-transparent"></div>
                  </>
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-indigo-950 via-[#131313] to-[#c9ff00]/10 flex items-center justify-center">
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_30%,rgba(201,255,0,0.08)_0%,transparent_60%)] pointer-events-none"></div>
                    <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/60 to-transparent"></div>
                    <img 
                      src="https://www.dropbox.com/scl/fi/eez8in6tuf5mgf3b4scz1/Nomad.svg?rlkey=6x9d65a0tljcelq7n6gmiy9px&raw=1" 
                      alt="Nomad Logo" 
                      className="w-20 h-20 opacity-15 select-none"
                    />
                  </div>
                )}
              </div>

              {/* Slide Content */}
              <div className="absolute inset-0 z-10 flex flex-col justify-start sm:justify-end p-6 sm:p-10 md:p-12 text-left pt-6 sm:pt-10">
                <div className="max-w-2xl space-y-3 sm:space-y-4">
                  {/* Badge Row */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] sm:text-xs font-extrabold tracking-wider bg-[#c9ff00] text-black uppercase">
                      <Flame size={12} className="fill-current" />
                      Trending #{index + 1}
                    </span>
                    {event.category && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] sm:text-xs font-semibold bg-[#1a1a1a]/80 backdrop-blur-md text-zinc-300 border border-zinc-700/50">
                        {event.category}
                      </span>
                    )}
                    {joins > 0 && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] sm:text-xs font-semibold bg-black/60 backdrop-blur-md text-[#c9ff00] border border-[#c9ff00]/20">
                        <Users size={12} />
                        <span className="sm:inline hidden">{joins} Attending</span>
                        <span className="inline sm:hidden">{joins}</span>
                      </span>
                    )}
                  </div>

                  {/* Title & Description */}
                  <Link to={`/events/${event.id}`} className="block group">
                    <h2 className="text-xl sm:text-3xl md:text-4xl font-sans font-extrabold text-white tracking-tight leading-tight group-hover:text-[#c9ff00] transition-colors line-clamp-1 sm:line-clamp-2">
                      {event.name}
                    </h2>
                  </Link>
                  <p className="text-xs sm:text-sm text-zinc-300 line-clamp-2 leading-relaxed max-w-xl">
                    {event.description}
                  </p>

                  {/* Date & Button Row */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 pt-2">
                    <div className="inline-flex items-center gap-2 text-xs text-zinc-400 bg-black/40 backdrop-blur-md border border-[#2A2A2A] px-3 py-1.5 rounded-lg shrink-0 w-full sm:w-auto justify-center sm:justify-start">
                      <Calendar size={13} className="text-[#c9ff00]" />
                      <span>{formatDate(event.startDate)}</span>
                    </div>
                    
                    <Link to={`/events/${event.id}`} className="w-full sm:w-auto shrink-0">
                      <Button variant="primary" className="h-9 w-full sm:w-auto px-4 text-xs font-bold rounded-xl bg-[#c9ff00] hover:bg-[#b1e500] text-black border-none flex items-center justify-center shadow-md">
                        <span>Explore Event</span>
                        <ArrowRight size={14} className="ml-1.5 shrink-0" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Slide Navigation Arrows (Desktop Only, Hover Visible) */}
      {events.length > 1 && (
        <>
          <button 
            onClick={prevSlide}
            className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 hover:bg-black/80 border border-zinc-800 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer z-20"
          >
            <ChevronLeft size={20} />
          </button>
          <button 
            onClick={nextSlide}
            className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 hover:bg-black/80 border border-zinc-800 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer z-20"
          >
            <ChevronRight size={20} />
          </button>
        </>
      )}

      {/* Pagination indicators (Poco-style bottom dots) */}
      {events.length > 1 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-black/30 backdrop-blur-md px-3 py-1.5 rounded-full">
          {events.map((_, idx) => (
            <button
              key={idx}
              onClick={() => {
                setCurrentIndex(idx);
              }}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx === currentIndex ? 'w-5 bg-[#c9ff00]' : 'w-1.5 bg-zinc-500/60 hover:bg-zinc-400'
              }`}
              aria-label={`Go to slide ${idx + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function Home() {
  const { user } = useAuth();
  const [events, setEvents] = useState<{ event: Event, hasJoined: boolean, isCreator: boolean, isBookmarked: boolean, joins: number }[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [showBookmarkedOnly, setShowBookmarkedOnly] = useState(false);
  const [isFilterPopupOpen, setIsFilterPopupOpen] = useState(false);
  const [tempSelectedCategory, setTempSelectedCategory] = useState('');
  const [location, setLocation] = useState<{lat: number, lng: number} | null>(null);
  const [selectedEventForModal, setSelectedEventForModal] = useState<{ event: Event, hasJoined: boolean, isCreator: boolean, isBookmarked: boolean, joins: number } | null>(null);
  const [showQuickRegister, setShowQuickRegister] = useState(false);
  const [shareModalEvent, setShareModalEvent] = useState<Event | null>(null);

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
    let unsubEvents: (() => void) | null = null;

    if (user) {
      setLoading(true);

      unsubEvents = db.subscribeToEvents(async (allEvents) => {
        if (!active) return;
        const liveEvents = allEvents.filter(e => e.status === 'Live' || e.status === 'Upcoming');
        
        try {
          const mapped = await Promise.all(liveEvents.map(async e => {
            const hasJoined = await db.hasJoined(e.id, user.id);
            const isBookmarked = await db.isBookmarked(e.id, user.id);
            const isCreator = e.creatorId === user.id;
            const stats = await db.getEventOverviewStats(e.id);
            return { event: e, hasJoined, isCreator, isBookmarked, joins: stats.participantsCount };
          }));
          if (active) {
            setEvents(mapped);
            setLoading(false);
          }
        } catch (err) {
          console.warn("Failed to update home events mapping:", err);
          if (active) setLoading(false);
        }
      });
    }

    return () => {
      active = false;
      if (unsubEvents) unsubEvents();
    };
  }, [user]);

  const joinEvent = async (id: string) => {
    if (navigator.vibrate) navigator.vibrate(50);
    try {
      await db.joinEvent(id, user!.id);
      
      const updated = events.map(e => {
        if (e.event.id === id) {
          return { ...e, hasJoined: true, joins: e.joins + 1 };
        }
        return e;
      });
      setEvents(updated);
      
      if (selectedEventForModal && selectedEventForModal.event.id === id) {
        setSelectedEventForModal(prev => prev ? { ...prev, hasJoined: true, joins: prev.joins + 1 } : null);
      }
      
      toast.success("Successfully registered for the event!");
    } catch (err) {
      toast.error("Failed to register for the event. Please try again.");
    }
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
    setShareModalEvent(event);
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
  const top5Events = [...events].sort((a, b) => b.joins - a.joins).slice(0, 5);
  
  const nearbyEvents = location 
    ? [...events].filter(e => e.event.lat && e.event.lng && calculateDistance(location.lat, location.lng, e.event.lat, e.event.lng) < 50)
    : [];

  const renderEventCard = (item: any, prefix: string) => {
    const { event, hasJoined, isCreator, isBookmarked, joins } = item;
    return (
      <motion.div key={`${prefix}-${event.id}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} whileHover={{ y: -4 }}>
        <Card 
          onClick={() => setSelectedEventForModal(item)}
          className="h-[480px] flex flex-col border border-[#2A2A2A] hover:border-[#c9ff00]/60 transition-all duration-300 shadow-md bg-[#131313] overflow-hidden relative rounded-2xl group cursor-pointer"
        >
          
          <div className="absolute top-3.5 right-3.5 z-10 flex items-center gap-2">
            <button 
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleShare(event); }} 
              className="w-9 h-9 bg-black/80 backdrop-blur-md border border-[#2A2A2A] rounded-full flex items-center justify-center text-zinc-200 hover:text-[#c9ff00] hover:border-[#c9ff00]/60 hover:bg-black active:scale-95 transition-all shadow-lg cursor-pointer"
              title="Share Event"
            >
              <Share2 size={16} />
            </button>
            <button 
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleBookmark(event.id); }} 
              className={`w-9 h-9 bg-black/80 backdrop-blur-md border border-[#2A2A2A] rounded-full flex items-center justify-center active:scale-95 transition-all shadow-lg cursor-pointer ${isBookmarked ? 'text-[#c9ff00] border-[#c9ff00]/40' : 'text-zinc-200 hover:text-[#c9ff00] hover:border-[#c9ff00]/60 hover:bg-black'}`}
              title="Bookmark Event"
            >
              {isBookmarked ? <Bookmark size={16} className="fill-current text-[#c9ff00]" /> : <Bookmark size={16} />}
            </button>
          </div>

          {event.imageUrl ? (
            <div className="h-52 bg-zinc-900 overflow-hidden relative shrink-0">
              <img src={event.imageUrl} alt={event.name} className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500" />
              <div className="absolute top-4 left-4 flex flex-col gap-2">
                 <Badge variant={event.status === 'Live' ? 'success' : event.status === 'Upcoming' ? 'warning' : 'secondary'} className="shadow-sm backdrop-blur-md bg-black/75 text-white border border-[#2A2A2A]">{event.status}</Badge>
                 {joins > 0 && <Badge variant="secondary" className="shadow-sm backdrop-blur-md bg-black/75 text-white border border-[#2A2A2A]"><Users size={12} className="mr-1 inline text-[#c9ff00]" /> {joins}</Badge>}
              </div>
            </div>
          ) : (
            <div className="h-52 bg-gradient-to-tr from-[#c9ff00]/10 to-zinc-900 flex items-center justify-center shrink-0 relative">
              <img src="https://www.dropbox.com/scl/fi/eez8in6tuf5mgf3b4scz1/Nomad.svg?rlkey=6x9d65a0tljcelq7n6gmiy9px&raw=1" alt="Nomad Logo" className="w-14 h-14 opacity-75" />
              <div className="absolute top-4 left-4 flex flex-col gap-2">
                 <Badge variant={event.status === 'Live' ? 'success' : event.status === 'Upcoming' ? 'warning' : 'secondary'} className="shadow-sm backdrop-blur-md bg-black/75 text-white border border-[#2A2A2A]">{event.status}</Badge>
                 {joins > 0 && <Badge variant="secondary" className="shadow-sm backdrop-blur-md bg-black/75 text-white border border-[#2A2A2A]"><Users size={12} className="mr-1 inline text-[#c9ff00]" /> {joins}</Badge>}
              </div>
            </div>
          )}
          <CardContent className="flex-1 flex flex-col p-6">
            <div className="flex justify-between items-start mb-2">
              {event.category && (
                 <div className="text-xs font-semibold text-[#c9ff00] tracking-wider uppercase flex items-center gap-1">
                    <Tag size={12} /> {event.category}
                 </div>
              )}
            </div>
            <h3 className="text-lg font-bold font-sans tracking-tight leading-tight line-clamp-1 text-white">{event.name}</h3>
            <p className="text-zinc-400 text-sm line-clamp-1 mt-2 leading-relaxed flex-1">
              {event.description.length > 55 ? `${event.description.slice(0, 52)}... See more` : event.description}
            </p>
            
            <div className="mt-4 space-y-2 text-sm text-zinc-400 shrink-0">
              {event.locationAddress && (
                 <div className="flex items-center space-x-2 text-zinc-400">
                    <MapPin size={14} className="text-[#c9ff00] shrink-0" />
                    <span className="line-clamp-1">{event.locationAddress}</span>
                 </div>
              )}
              <div className="flex items-center space-x-2 bg-[#1A1A1A]/40 border border-[#2A2A2A]/40 p-2 rounded-xl text-xs">
                <Calendar size={13} className="text-[#c9ff00]" />
                <span className="font-semibold text-zinc-300">{formatDate(event.startDate)}</span>
                <span className="text-zinc-600">&rarr;</span>
                <span className="font-semibold text-zinc-300">{formatDate(event.endDate)}</span>
              </div>
            </div>
            <div className="mt-6 pt-4 border-t border-[#2A2A2A]/60 shrink-0">
              <Link to={isCreator ? `/events/${event.id}/manage` : `/events/${event.id}`} className="w-full block" onClick={(e) => e.stopPropagation()}>
                <Button variant={hasJoined || isCreator ? "secondary" : "primary"} className="w-full rounded-xl font-bold h-10 text-xs">
                  {isCreator ? <Settings size={14} className="mr-1.5" /> : null}
                  <span>{isCreator ? 'Manage Event' : (hasJoined ? 'Open Event' : 'Get Invitation')}</span>
                  {!isCreator && <ArrowRight size={14} className="ml-1.5 group-hover:translate-x-0.5 transition-transform" />}
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    );
  };

  return (
    <div className="space-y-12 md:space-y-16">
      {/* 0. Top 5 Events Cover Carousel Section */}
      {loading ? (
        <CarouselSkeleton />
      ) : (
        <EventCarousel events={top5Events} />
      )}

      {/* 1. Hero Section */}
      <section className="text-left py-4 md:py-8 relative">
        {/* Soft, premium ambient radial gradients behind the text, unclipped */}
        <div className="absolute top-1/2 left-0 -translate-y-1/2 w-[350px] h-[350px] bg-[#c9ff00]/6 rounded-full blur-[90px] pointer-events-none z-0"></div>
        <div className="absolute top-1/2 left-1/3 -translate-y-1/2 w-[300px] h-[300px] bg-purple-500/4 rounded-full blur-[80px] pointer-events-none z-0"></div>
        
        <div className="max-w-3xl space-y-6 relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#1A1A1A]/80 backdrop-blur-md border border-[#2A2A2A] rounded-full text-xs font-semibold tracking-tight text-[#c9ff00] uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-[#c9ff00] animate-pulse"></span>
            Nomad Protocol
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-sans font-bold tracking-tight text-white leading-[1.1]">
            Explore, Connect & <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#c9ff00] to-white">Earn Rewards</span>
          </h1>
          <p className="text-base md:text-lg text-zinc-300 leading-relaxed max-w-2xl">
            Discover premier tech jams, music festivals, and design workshops. Join active missions, collaborate with nomad teams, and claim exclusive digital credentials.
          </p>
        </div>
      </section>

      {/* 2. Unified Search & Filters Bar */}
      <section className="space-y-4">
        <div className="relative flex flex-row items-center bg-[#131313] border border-[#2A2A2A] rounded-xl shadow-lg pl-4 pr-2.5 py-1.5 focus-within:border-[#c9ff00] focus-within:ring-1 focus-within:ring-[#c9ff00]/20 transition-all">
          <Search size={18} className="text-zinc-500 pointer-events-none mr-2.5 shrink-0 z-10" />
          <input 
            type="text" 
            placeholder="Search events..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-transparent border-none outline-none focus:outline-none focus:ring-0 text-white font-sans text-sm placeholder:text-zinc-500 py-1.5"
          />
          {/* Clickable Icons Container nested inside the bar on the right */}
          <div className="flex items-center gap-1.5 shrink-0 pl-2">
            {/* Saved Events Toggle */}
            <button
              onClick={() => {
                if (navigator.vibrate) navigator.vibrate(20);
                setShowBookmarkedOnly(!showBookmarkedOnly);
              }}
              className={`p-2 rounded-lg border transition-all cursor-pointer ${
                showBookmarkedOnly 
                  ? 'bg-[#c9ff00] border-transparent text-black' 
                  : 'bg-[#2A2A2A]/40 border-[#3A3A3A] text-zinc-400 hover:text-white'
              }`}
              title="Filter by Saved Events"
            >
              <Bookmark size={15} className={showBookmarkedOnly ? "fill-current" : ""} />
            </button>

            {/* Category Filter Popup Trigger */}
            <button
              onClick={() => {
                if (navigator.vibrate) navigator.vibrate(20);
                setTempSelectedCategory(selectedCategory);
                setIsFilterPopupOpen(true);
              }}
              className={`p-2 rounded-lg border transition-all cursor-pointer ${
                selectedCategory !== ''
                  ? 'bg-[#c9ff00] border-transparent text-black'
                  : 'bg-[#2A2A2A]/40 border-[#3A3A3A] text-zinc-400 hover:text-white'
              }`}
              title="Choose Categories"
            >
              <SlidersHorizontal size={15} />
            </button>
          </div>
        </div>

        {/* Selected Category Tag Indicator (if any category is active) */}
        {selectedCategory && (
          <div className="flex items-center gap-2 px-1">
            <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">Active Category:</span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#c9ff00]/10 text-[#c9ff00] border border-[#c9ff00]/20">
              {selectedCategory}
              <button 
                onClick={() => setSelectedCategory('')} 
                className="hover:text-white ml-1 font-bold text-zinc-400 cursor-pointer"
              >
                &times;
              </button>
            </span>
          </div>
        )}
      </section>

      {/* Category Filter Popup Modal */}
      <AnimatePresence>
        {isFilterPopupOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsFilterPopupOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            
            {/* Modal Body */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative w-full max-w-sm bg-[#131313] border border-[#2A2A2A] p-6 rounded-2xl shadow-2xl z-10 text-left space-y-5"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold uppercase tracking-wider text-white">Filter Categories</h3>
                <button 
                  onClick={() => setIsFilterPopupOpen(false)}
                  className="text-zinc-500 hover:text-white transition-colors cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setTempSelectedCategory('')}
                  className={`px-3 py-2.5 text-xs font-semibold rounded-xl border text-center transition-all cursor-pointer ${
                    tempSelectedCategory === '' 
                      ? 'bg-[#c9ff00] text-black border-transparent font-bold' 
                      : 'bg-[#1A1A1A] text-zinc-400 border-[#2A2A2A]/60 hover:text-white'
                  }`}
                >
                  All Events
                </button>
                {allCategories.map(cat => (
                  <button
                    key={cat}
                    onClick={() => setTempSelectedCategory(cat)}
                    className={`px-3 py-2.5 text-xs font-semibold rounded-xl border text-center transition-all cursor-pointer ${
                      tempSelectedCategory === cat 
                        ? 'bg-[#c9ff00] text-black border-transparent font-bold' 
                        : 'bg-[#1A1A1A] text-zinc-400 border-[#2A2A2A]/60 hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="pt-2 flex items-center gap-3">
                <Button 
                  onClick={() => {
                    setSelectedCategory(tempSelectedCategory);
                    setIsFilterPopupOpen(false);
                    toast.success(tempSelectedCategory ? `Filtering by ${tempSelectedCategory}` : "Showing all events");
                  }}
                  className="flex-1 bg-[#c9ff00] hover:bg-[#b1e500] text-black font-extrabold text-xs h-10 rounded-xl"
                >
                  Apply Filters
                </Button>
                <Button 
                  variant="ghost"
                  onClick={() => {
                    setTempSelectedCategory('');
                    setSelectedCategory('');
                    setIsFilterPopupOpen(false);
                    toast.success("Filters cleared");
                  }}
                  className="h-10 text-xs text-zinc-400 hover:text-white border border-[#2A2A2A] rounded-xl px-4"
                >
                  Reset
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Layout */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="h-[460px] flex flex-col bg-[#131313] border border-[#2A2A2A] rounded-2xl overflow-hidden shadow-sm">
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
        <div className="space-y-16">
          {/* 4. Featured Events Spotlight Section */}
          {!searchQuery && !selectedCategory && !showBookmarkedOnly && filteredEvents.length > 0 && (
            <section className="space-y-6">
              <div className="flex items-center gap-2">
                <Compass className="text-[#c9ff00]" size={20} />
                <h2 className="text-2xl font-sans font-bold text-white tracking-tight">Featured Spotlight</h2>
              </div>
              
              {(() => {
                const featured = filteredEvents[0]; // Spotlight the first active event
                const { event, hasJoined, isCreator, isBookmarked, joins } = featured;
                return (
                  <motion.div 
                    initial={{ opacity: 0, y: 15 }} 
                    animate={{ opacity: 1, y: 0 }} 
                    transition={{ duration: 0.4 }}
                    className="group"
                  >
                    <div 
                      onClick={() => setSelectedEventForModal(featured)}
                      className="grid grid-cols-1 lg:grid-cols-12 bg-[#131313] border border-[#2A2A2A] hover:border-[#c9ff00]/60 rounded-3xl overflow-hidden transition-all duration-300 shadow-xl relative min-h-[380px] cursor-pointer"
                    >
                      {/* Cover image (asymmetric 5-span column on desktop) */}
                      <div className="lg:col-span-6 relative bg-zinc-900 min-h-[240px] lg:min-h-full overflow-hidden shrink-0">
                        {event.imageUrl ? (
                          <img src={event.imageUrl} alt={event.name} className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500" />
                        ) : (
                          <div className="absolute inset-0 bg-gradient-to-tr from-brand-950/20 to-zinc-900 flex items-center justify-center">
                            <img src="https://www.dropbox.com/scl/fi/eez8in6tuf5mgf3b4scz1/Nomad.svg?rlkey=6x9d65a0tljcelq7n6gmiy9px&raw=1" alt="Nomad Logo" className="w-20 h-20 opacity-70" />
                          </div>
                        )}
                        <div className="absolute top-4 left-4 flex flex-col gap-2 z-10">
                          <Badge variant={event.status === 'Live' ? 'success' : event.status === 'Upcoming' ? 'warning' : 'secondary'} className="backdrop-blur-md bg-black/75 border border-[#2A2A2A]">{event.status}</Badge>
                        </div>
                      </div>

                      {/* Info Panel (7-span column on desktop) */}
                      <div className="lg:col-span-6 p-8 lg:p-10 flex flex-col justify-between">
                        <div className="space-y-4">
                          <div className="flex items-center justify-between">
                            {event.category && (
                              <span className="text-xs font-bold text-[#c9ff00] uppercase tracking-wider block">{event.category}</span>
                            )}
                            <div className="flex items-center gap-2">
                              <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleShare(event); }} className="w-9 h-9 bg-[#1F1F1F] hover:bg-black border border-[#2A2A2A] hover:border-[#c9ff00]/60 rounded-full flex items-center justify-center text-zinc-300 hover:text-[#c9ff00] transition-all cursor-pointer shadow" title="Share Event">
                                <Share2 size={16} />
                              </button>
                              <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleBookmark(event.id); }} className={`w-9 h-9 bg-[#1F1F1F] hover:bg-black border border-[#2A2A2A] hover:border-[#c9ff00]/60 rounded-full flex items-center justify-center transition-all cursor-pointer shadow ${isBookmarked ? 'text-[#c9ff00] border-[#c9ff00]/40' : 'text-zinc-300 hover:text-[#c9ff00]'}`} title="Bookmark Event">
                                <Bookmark size={16} className={isBookmarked ? "fill-current text-[#c9ff00]" : ""} />
                              </button>
                            </div>
                          </div>
                          <h3 className="text-2xl lg:text-3xl font-sans font-bold text-white tracking-tight leading-tight">{event.name}</h3>
                          <p className="text-sm text-[#D0D0D0] leading-relaxed line-clamp-3 lg:line-clamp-4">{event.description}</p>
                        </div>

                        <div className="mt-8 pt-6 border-t border-[#2A2A2A] space-y-4">
                          <div className="flex flex-wrap gap-4 text-xs text-zinc-400">
                            {event.locationAddress && (
                              <div className="flex items-center gap-1.5">
                                <MapPin size={14} className="text-[#c9ff00]" />
                                <span className="line-clamp-1">{event.locationAddress}</span>
                              </div>
                            )}
                            {joins > 0 && (
                              <div className="flex items-center gap-1.5">
                                <Users size={14} className="text-[#c9ff00]" />
                                <span>{joins} attending</span>
                              </div>
                            )}
                          </div>

                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-2">
                            <div className="text-xs text-zinc-400 bg-[#1A1A1A] border border-[#2A2A2A] px-3 py-2 rounded-lg inline-flex items-center gap-2">
                              <Calendar size={13} className="text-[#c9ff00]" />
                              <span>{formatDate(event.startDate)} &rarr; {formatDate(event.endDate)}</span>
                            </div>
                            <Link to={`/events/${event.id}`} onClick={(e) => e.stopPropagation()}>
                              <Button variant={hasJoined || isCreator ? "secondary" : "primary"} className="w-full sm:w-auto h-10 px-6 font-semibold">
                                <span>{isCreator ? 'Manage Event' : (hasJoined ? 'Open Event' : 'Get Invitation')}</span>
                              </Button>
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })()}
            </section>
          )}

          {/* 5. Trending Section */}
          {!searchQuery && !selectedCategory && !showBookmarkedOnly && trendingEvents.length > 0 && (
            <section className="space-y-6">
              <div className="flex items-center gap-2">
                <Flame className="text-[#c9ff00]" size={20} />
                <h2 className="text-2xl font-sans font-bold text-white tracking-tight">Trending Now</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
                {trendingEvents.map(item => renderEventCard(item, 'trending'))}
              </div>
            </section>
          )}

          {/* 6. Nearby Section */}
          {!searchQuery && !selectedCategory && !showBookmarkedOnly && location && nearbyEvents.length > 0 && (
            <section className="space-y-6">
              <div className="flex items-center gap-2">
                <MapPin className="text-[#c9ff00]" size={20} />
                <h2 className="text-2xl font-sans font-bold text-white tracking-tight">Nearby Events</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
                {nearbyEvents.slice(0, 3).map(item => renderEventCard(item, 'nearby'))}
              </div>
            </section>
          )}

          {/* 7. All Events Section */}
          <section className="space-y-6 pt-6 border-t border-[#2A2A2A]/50">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-sans font-bold text-white tracking-tight">
                {searchQuery || selectedCategory || showBookmarkedOnly ? 'Search Results' : 'Explore All Events'}
              </h2>
              {filteredEvents.length > 0 && (
                <span className="text-xs text-[#8A8A8A] font-semibold bg-[#131313] border border-[#2A2A2A] px-2.5 py-1 rounded-md">
                  {filteredEvents.length} {filteredEvents.length === 1 ? 'event' : 'events'} found
                </span>
              )}
            </div>
            
            {filteredEvents.length === 0 ? (
              <Card className="text-center py-16 bg-[#131313] border-dashed border-2 border-[#2A2A2A] rounded-2xl">
                <div className="text-zinc-600 mb-4 flex justify-center">
                  <img src="https://www.dropbox.com/scl/fi/eez8in6tuf5mgf3b4scz1/Nomad.svg?rlkey=6x9d65a0tljcelq7n6gmiy9px&raw=1" alt="Nomad Logo" className="w-12 h-12 opacity-40 grayscale" />
                </div>
                <h3 className="text-lg font-bold text-white font-sans">No Events Found</h3>
                <p className="text-sm text-zinc-500 mt-2 max-w-sm mx-auto">
                  We couldn't find any events matching your current search parameters. Reset your filters to view other experiences.
                </p>
                <div className="mt-6 flex justify-center">
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('');
                      setShowBookmarkedOnly(false);
                    }}
                    className="h-10 px-5 text-xs font-semibold"
                  >
                    Reset Filters
                  </Button>
                </div>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
                {filteredEvents.map((item) => renderEventCard(item, 'all'))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Quick Join/Registration Modal */}
      <AnimatePresence>
        {selectedEventForModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedEventForModal(null)}
              className="absolute inset-0 bg-black/85 backdrop-blur-md"
            />

            {/* Modal Body */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: "spring", duration: 0.4 }}
              className="relative w-full max-w-xl bg-[#131313] border border-[#2A2A2A] rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh] z-10 text-left"
            >
              {/* Cover Image Banner */}
              <div className="relative h-48 md:h-56 shrink-0 bg-zinc-900 border-b border-[#2A2A2A]">
                {selectedEventForModal.event.imageUrl ? (
                  <img
                    src={selectedEventForModal.event.imageUrl}
                    alt={selectedEventForModal.event.name}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-tr from-[#c9ff00]/10 to-zinc-900 flex items-center justify-center">
                    <img src="https://www.dropbox.com/scl/fi/eez8in6tuf5mgf3b4scz1/Nomad.svg?rlkey=6x9d65a0tljcelq7n6gmiy9px&raw=1" alt="Nomad Logo" className="w-16 h-16 opacity-40" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent"></div>
                
                {/* Close Button */}
                <button
                  onClick={() => setSelectedEventForModal(null)}
                  className="absolute top-4 right-4 z-20 w-8 h-8 rounded-full bg-black/60 backdrop-blur-md hover:bg-black/80 border border-[#2A2A2A] text-zinc-400 hover:text-white flex items-center justify-center transition-all cursor-pointer active:scale-90"
                >
                  <X size={16} />
                </button>

                {/* Overlaid Tags/Badges */}
                <div className="absolute bottom-4 left-6 right-6 flex items-end justify-between">
                  <div className="flex flex-wrap gap-2">
                    <Badge variant={selectedEventForModal.event.status === 'Live' ? 'success' : selectedEventForModal.event.status === 'Upcoming' ? 'warning' : 'secondary'} className="backdrop-blur-md bg-black/75 text-white border border-[#2A2A2A]">
                      {selectedEventForModal.event.status}
                    </Badge>
                    {selectedEventForModal.event.category && (
                      <Badge className="backdrop-blur-md bg-[#c9ff00]/15 text-[#c9ff00] border border-[#c9ff00]/30">
                        {selectedEventForModal.event.category}
                      </Badge>
                    )}
                  </div>
                  {selectedEventForModal.joins > 0 && (
                    <div className="text-xs font-semibold text-zinc-300 bg-black/60 backdrop-blur-md border border-[#2A2A2A] px-2.5 py-1 rounded-lg flex items-center gap-1.5">
                      <Users size={12} className="text-[#c9ff00]" />
                      <span className="sm:inline hidden">{selectedEventForModal.joins} Attending</span>
                      <span className="inline sm:hidden">{selectedEventForModal.joins}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Scrollable Content Area */}
              <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6 scrollbar-thin">
                <div className="space-y-2">
                  <h3 className="text-2xl font-bold font-sans tracking-tight text-white">{selectedEventForModal.event.name}</h3>
                  <p className="text-zinc-400 text-sm leading-relaxed whitespace-pre-wrap">{selectedEventForModal.event.description}</p>
                </div>

                <div className="p-4 bg-[#1A1A1A]/40 border border-[#2A2A2A]/40 rounded-2xl space-y-3.5 text-sm text-zinc-300">
                  {selectedEventForModal.event.locationAddress && (
                    <div className="flex items-center gap-2.5">
                      <MapPin size={15} className="text-[#c9ff00] shrink-0" />
                      <span className="line-clamp-2">{selectedEventForModal.event.locationAddress}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2.5">
                    <Calendar size={15} className="text-[#c9ff00] shrink-0" />
                    <div>
                      <span className="font-semibold text-white">{formatDate(selectedEventForModal.event.startDate)}</span>
                      <span className="text-zinc-500 mx-2">&rarr;</span>
                      <span className="font-semibold text-white">{formatDate(selectedEventForModal.event.endDate)}</span>
                    </div>
                  </div>
                </div>

                {selectedEventForModal.event.tags && selectedEventForModal.event.tags.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-zinc-500 tracking-wider uppercase block">Tags</span>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedEventForModal.event.tags.map(tag => (
                        <span key={tag} className="text-[11px] font-medium bg-zinc-900 text-zinc-400 px-2 py-1 rounded-md border border-zinc-800/40">
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom Sticky Action Panel */}
              <div className="p-6 border-t border-[#2A2A2A] bg-[#1A1A1A]/20 flex flex-col sm:flex-row items-center gap-4 shrink-0">
                {selectedEventForModal.isCreator ? (
                  <>
                    <div className="flex-1 text-center sm:text-left">
                      <span className="text-xs font-semibold text-zinc-400 block">Organizer Workspace</span>
                      <p className="text-[11px] text-[#c9ff00] mt-0.5">You hosted this event</p>
                    </div>
                    <Link to={`/events/${selectedEventForModal.event.id}`} onClick={() => setSelectedEventForModal(null)} className="w-full sm:w-auto shrink-0">
                      <Button className="w-full bg-zinc-900 border border-zinc-800 text-white hover:bg-zinc-800 font-bold h-11 px-6 rounded-xl flex items-center justify-center gap-2">
                        <Settings size={15} className="text-[#c9ff00]" />
                        <span>Manage Event</span>
                      </Button>
                    </Link>
                  </>
                ) : selectedEventForModal.hasJoined ? (
                  <>
                    <div className="flex-1 text-center sm:text-left">
                      <span className="text-xs font-semibold text-zinc-400 block">Registration Status</span>
                      <p className="text-[11px] text-emerald-400 mt-0.5">You are registered for this event! 🎉</p>
                    </div>
                    <Link to={`/events/${selectedEventForModal.event.id}`} onClick={() => setSelectedEventForModal(null)} className="w-full sm:w-auto shrink-0">
                      <Button className="w-full bg-[#c9ff00]/10 border border-[#c9ff00]/30 hover:bg-[#c9ff00]/20 text-[#c9ff00] font-bold h-11 px-6 rounded-xl flex items-center justify-center gap-1.5">
                        <span>Open Dashboard</span>
                        <ExternalLink size={14} />
                      </Button>
                    </Link>
                  </>
                ) : (
                  <>
                    <div className="flex-1 text-center sm:text-left">
                      <span className="text-xs font-semibold text-zinc-400 block">Quick Join Protocol</span>
                      <p className="text-[11px] text-zinc-500 mt-0.5">Instant registration & entry</p>
                    </div>
                    <Button
                      onClick={() => setShowQuickRegister(true)}
                      className="w-full sm:w-auto bg-[#c9ff00] hover:bg-[#b1e500] text-black font-bold h-11 px-8 rounded-xl shrink-0 flex items-center justify-center gap-2"
                    >
                      <span>Register Now</span>
                      <ArrowRight size={15} />
                    </Button>
                  </>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {showQuickRegister && selectedEventForModal && (
        <RegistrationModal
          event={selectedEventForModal.event}
          userId={user!.id}
          onClose={() => setShowQuickRegister(false)}
          onSuccess={(status) => {
            const eventId = selectedEventForModal.event.id;
            setEvents(events.map(e => {
              if (e.event.id === eventId) {
                return { ...e, hasJoined: status === 'Approved', joins: e.joins + (status === 'Approved' ? 1 : 0) };
              }
              return e;
            }));
            setShowQuickRegister(false);
            setSelectedEventForModal(null);
          }}
        />
      )}

      {shareModalEvent && (
        <ShareModal
          event={shareModalEvent}
          isOpen={!!shareModalEvent}
          onClose={() => setShareModalEvent(null)}
          currentUserDisplayName={user?.name}
        />
      )}
    </div>
  );
}
