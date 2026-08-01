import { useEffect, useState } from 'react';
import { db } from '../lib/db';
import { Event } from '../types';
import { useAuth } from '../lib/AuthContext';
import { calculateDistance } from '../lib/utils';
import { Card, CardContent } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Link } from 'react-router-dom';
import { Calendar as CalendarIcon, MapPin, ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react';
import { motion } from 'motion/react';

export function CalendarView() {
  const { user } = useAuth();
  const [events, setEvents] = useState<{ event: Event, hasJoined: boolean }[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  
  const [location, setLocation] = useState<{lat: number, lng: number} | null>(null);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [filterMode, setFilterMode] = useState<'All' | 'Joined' | 'Nearby'>('All');

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        (err) => console.log('Location denied', err)
      );
    }
    
    let unsubEvents: (() => void) | null = null;
    let active = true;

    if (user) {
      unsubEvents = db.subscribeToEvents(async (all) => {
        if (!active) return;
        const live = all.filter(e => e.status !== 'Draft' && e.status !== 'Canceled');
        try {
          const mapped = await Promise.all(live.map(async e => {
            const hasJoined = await db.hasJoined(e.id, user.id);
            return { event: e, hasJoined };
          }));
          if (active) setEvents(mapped);
        } catch (err) {
          console.warn("Calendar real-time sync error:", err);
        }
      });
    }

    return () => {
      active = false;
      if (unsubEvents) unsubEvents();
    };
  }, [user]);

  const allCategories = ['Technology', 'Music', 'Sports', 'Art', 'Food & Drink', 'Networking', 'Other'];

  const filteredEvents = events.filter(e => {
    if (filterMode === 'Joined' && !e.hasJoined) return false;
    if (filterMode === 'Nearby' && location && e.event.lat && e.event.lng) {
      const dist = calculateDistance(location.lat, location.lng, e.event.lat, e.event.lng);
      if (dist > 50) return false; // Within 50km
    } else if (filterMode === 'Nearby' && (!location || !e.event.lat)) {
      return false; // hide if location is unknown or event has no location
    }
    
    if (selectedCategory && e.event.category !== selectedCategory) return false;
    
    // Date filter
    const eventStart = new Date(e.event.startDate);
    const eventEnd = new Date(e.event.endDate);
    const sDate = new Date(selectedDate);
    sDate.setHours(0,0,0,0);
    eventStart.setHours(0,0,0,0);
    eventEnd.setHours(23,59,59,999);
    
    return sDate >= eventStart && sDate <= eventEnd;
  });

  // Calendar dates generation
  const daysInMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 0).getDate();
  const firstDay = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1).getDay();
  const days = Array.from({length: daysInMonth}, (_, i) => i + 1);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-sans font-bold text-white">Events Calendar</h1>
        <p className="text-zinc-400 mt-2 text-sm">View and filter events by date and location parameters.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#131313] border border-[#2A2A2A] p-4 rounded-2xl shadow-xl max-w-xl">
        <div className="relative w-full">
          <select 
            value={filterMode} 
            onChange={(e) => setFilterMode(e.target.value as any)}
            className="w-full appearance-none px-4 py-3 bg-[#1A1A1A] text-white border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00]/40 cursor-pointer transition-all hover:bg-[#202020] text-sm pr-10"
          >
            <option value="All" className="bg-[#131313] text-white">All Events</option>
            <option value="Joined" className="bg-[#131313] text-white">My Joined Events</option>
            <option value="Nearby" className="bg-[#131313] text-white">Nearby ({'<50km'})</option>
          </select>
          <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none text-zinc-500">
             <ChevronDown size={16} />
          </div>
        </div>
        
        <div className="relative w-full">
          <select 
            value={selectedCategory} 
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full appearance-none px-4 py-3 bg-[#1A1A1A] text-white border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00]/40 cursor-pointer transition-all hover:bg-[#202020] text-sm pr-10"
          >
            <option value="" className="bg-[#131313] text-white">All Categories</option>
            {allCategories.map(c => <option key={c} value={c} className="bg-[#131313] text-white">{c}</option>)}
          </select>
          <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none text-zinc-500">
             <ChevronDown size={16} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-1 p-6 h-fit sticky top-24 bg-[#131313] border border-[#2A2A2A] rounded-2xl">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-base font-bold font-sans text-white uppercase tracking-wider">{selectedDate.toLocaleString('default', { month: 'long', year: 'numeric' })}</h2>
            <div className="flex gap-2">
              <button 
                type="button"
                className="w-8 h-8 rounded-lg border border-[#2A2A2A] bg-[#1A1A1A] hover:bg-[#202020] hover:border-[#c9ff00] text-zinc-400 hover:text-white flex items-center justify-center transition-all cursor-pointer active:scale-95" 
                onClick={() => setSelectedDate(new Date(selectedDate.getFullYear(), selectedDate.getMonth() - 1, 1))}
              >
                <ChevronLeft size={16} />
              </button>
              <button 
                type="button"
                className="w-8 h-8 rounded-lg border border-[#2A2A2A] bg-[#1A1A1A] hover:bg-[#202020] hover:border-[#c9ff00] text-zinc-400 hover:text-white flex items-center justify-center transition-all cursor-pointer active:scale-95" 
                onClick={() => setSelectedDate(new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 1))}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
          
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold uppercase tracking-wider text-zinc-600 mb-2">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => <div key={d}>{d}</div>)}
          </div>
          
          <div className="grid grid-cols-7 gap-1">
            {Array.from({length: firstDay}).map((_, i) => <div key={`empty-${i}`} />)}
            {days.map(d => {
              const date = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), d);
              const isSelected = date.getDate() === selectedDate.getDate() && date.getMonth() === selectedDate.getMonth() && date.getFullYear() === selectedDate.getFullYear();
              
              // Has active events on this date
              const hasEvents = events.some(e => {
                const s = new Date(e.event.startDate); s.setHours(0,0,0,0);
                const ex = new Date(e.event.endDate); ex.setHours(23,59,59,999);
                return date >= s && date <= ex;
              });

              return (
                <button 
                  key={d} 
                  type="button"
                  onClick={() => setSelectedDate(date)}
                  className={`aspect-square flex items-center justify-center rounded-lg text-xs font-semibold transition-all relative cursor-pointer ${isSelected ? 'bg-[#c9ff00] text-black font-bold shadow-md shadow-[#c9ff00]/10' : 'hover:bg-[#1A1A1A] text-zinc-300'}`}
                >
                  {d}
                  {hasEvents && !isSelected && <div className="absolute bottom-1 w-1 h-1 rounded-full bg-[#c9ff00]" />}
                </button>
              )
            })}
          </div>
        </Card>

        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-xl font-bold font-sans text-white border-b border-[#2A2A2A] pb-3 mb-4">{selectedDate.toDateString()}</h2>
          {filteredEvents.length === 0 ? (
            <Card className="text-center py-12 bg-zinc-900/10 border-dashed border-2 border-[#2A2A2A] rounded-2xl">
              <CalendarIcon size={32} className="mx-auto text-zinc-600 mb-3" />
              <p className="text-zinc-400 text-sm">No events found matching your criteria on this date.</p>
            </Card>
          ) : (
            filteredEvents.map(({event}) => (
              <motion.div key={event.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                <Link to={`/events/${event.id}`}>
                  <Card className="flex flex-col sm:flex-row overflow-hidden bg-[#131313] border border-[#2A2A2A] hover:border-[#c9ff00]/40 transition-all rounded-2xl">
                    {event.imageUrl && (
                      <div className="w-full sm:w-48 h-32 sm:h-auto shrink-0 border-r border-[#2A2A2A]">
                        <img src={event.imageUrl} className="w-full h-full object-cover" alt="" />
                      </div>
                    )}
                    <div className="p-5 flex-1">
                      <div className="flex justify-between items-start gap-4">
                        <h3 className="font-bold font-sans text-lg text-white mb-1 line-clamp-1 hover:text-[#c9ff00] transition-colors">{event.name}</h3>
                        <Badge variant="secondary" className="bg-[#1A1A1A] text-zinc-300 border border-[#2A2A2A] shrink-0">{event.status}</Badge>
                      </div>
                      <p className="text-sm text-zinc-400 line-clamp-2 mt-1 mb-4 leading-relaxed">{event.description}</p>
                      
                      {event.locationAddress && (
                         <div className="flex items-center text-xs text-zinc-500 mt-2 font-medium">
                           <MapPin size={12} className="mr-1.5 text-[#c9ff00]" /> {event.locationAddress}
                         </div>
                      )}
                    </div>
                  </Card>
                </Link>
              </motion.div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
