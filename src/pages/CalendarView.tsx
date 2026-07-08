import { useEffect, useState } from 'react';
import { db } from '../lib/db';
import { Event } from '../types';
import { useAuth } from '../lib/AuthContext';
import { calculateDistance } from '../lib/utils';
import { Card, CardContent } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Link } from 'react-router-dom';
import { Calendar as CalendarIcon, MapPin } from 'lucide-react';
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
    
    const load = async () => {
      const all = await db.getEvents();
      const live = all.filter(e => e.status !== 'Draft' && e.status !== 'Canceled');
      const mapped = await Promise.all(live.map(async e => {
        const hasJoined = await db.hasJoined(e.id, user!.id);
        return { event: e, hasJoined };
      }));
      setEvents(mapped);
    };
    if (user) load();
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
        <h1 className="text-3xl font-display font-bold text-white">Events Calendar</h1>
        <p className="text-zinc-400 mt-2">View events by date and location.</p>
      </div>

      <div className="flex flex-wrap gap-4 items-center bg-[#0c0c0c] border border-zinc-800 p-4 rounded-2xl shadow-xl">
        <select 
          value={filterMode} 
          onChange={(e) => setFilterMode(e.target.value as any)}
          className="px-4 py-2 bg-zinc-900/50 text-zinc-300 border border-zinc-800 rounded-xl focus:outline-none focus:border-brand-500 cursor-pointer transition-all hover:bg-zinc-900"
        >
          <option value="All">All Events</option>
          <option value="Joined">My Joined Events</option>
          <option value="Nearby">Nearby ({'<50km'})</option>
        </select>
        
        <select 
          value={selectedCategory} 
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="px-4 py-2 bg-zinc-900/50 text-zinc-300 border border-zinc-800 rounded-xl focus:outline-none focus:border-brand-500 cursor-pointer transition-all hover:bg-zinc-900"
        >
          <option value="">All Categories</option>
          {allCategories.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-1 p-6 h-fit sticky top-24 bg-[#0c0c0c] border border-zinc-800 rounded-2xl">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-lg font-bold font-display text-white">{selectedDate.toLocaleString('default', { month: 'long', year: 'numeric' })}</h2>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setSelectedDate(new Date(selectedDate.getFullYear(), selectedDate.getMonth() - 1, 1))}>&lt;</Button>
              <Button variant="outline" size="sm" onClick={() => setSelectedDate(new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 1))}>&gt;</Button>
            </div>
          </div>
          
          <div className="grid grid-cols-7 gap-1 text-center text-sm mb-2">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => <div key={d} className="font-medium text-zinc-500">{d}</div>)}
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
                  onClick={() => setSelectedDate(date)}
                  className={`aspect-square flex items-center justify-center rounded-lg text-sm transition-all relative ${isSelected ? 'bg-brand-500 text-black font-bold shadow-md' : 'hover:bg-zinc-900 text-zinc-300'}`}
                >
                  {d}
                  {hasEvents && !isSelected && <div className="absolute bottom-1 w-1 h-1 rounded-full bg-brand-500" />}
                </button>
              )
            })}
          </div>
        </Card>

        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-xl font-bold font-display text-white mb-4">{selectedDate.toDateString()}</h2>
          {filteredEvents.length === 0 ? (
            <Card className="text-center py-12 bg-zinc-900/10 border-dashed border-2 border-zinc-800 rounded-2xl">
              <CalendarIcon size={32} className="mx-auto text-zinc-600 mb-3" />
              <p className="text-zinc-400">No events found matching your criteria on this date.</p>
            </Card>
          ) : (
            filteredEvents.map(({event}) => (
              <motion.div key={event.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                <Link to={`/events/${event.id}`}>
                  <Card className="flex flex-col sm:flex-row overflow-hidden bg-[#0c0c0c] border border-zinc-800 hover:border-brand-500/50 hover:shadow-[0_0_30px_rgba(201,255,0,0.05)] transition-all rounded-2xl">
                    {event.imageUrl && (
                      <div className="w-full sm:w-48 h-32 sm:h-auto shrink-0">
                        <img src={event.imageUrl} className="w-full h-full object-cover" alt="" />
                      </div>
                    )}
                    <div className="p-4 flex-1">
                      <div className="flex justify-between items-start">
                        <h3 className="font-bold font-display text-lg text-white mb-1 line-clamp-1">{event.name}</h3>
                        <Badge variant="secondary" className="bg-zinc-900 text-zinc-300 border border-zinc-800">{event.status}</Badge>
                      </div>
                      <p className="text-sm text-zinc-400 line-clamp-2 mb-3">{event.description}</p>
                      
                      {event.locationAddress && (
                         <div className="flex items-center text-xs text-zinc-500 mt-2">
                           <MapPin size={12} className="mr-1 text-brand-500" /> {event.locationAddress}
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
