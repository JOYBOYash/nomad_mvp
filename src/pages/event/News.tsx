import { useOutletContext } from 'react-router-dom';
import { Event, EventUpdate } from '@/src/types';
import { useEffect, useState } from 'react';
import { db } from '@/src/lib/db';
import { Newspaper } from 'lucide-react';
import { Card } from '@/src/components/ui/Card';

export function News() {
  const { event } = useOutletContext<{ event: Event }>();
  const [updates, setUpdates] = useState<EventUpdate[]>([]);

  useEffect(() => {
    db.getEventUpdates(event.id).then(setUpdates);
  }, [event.id]);

  return (
    <div className="space-y-8 w-full">
      <div className="flex items-center space-x-3 mb-8">
        <Newspaper className="text-[#c9ff00]" size={32} />
        <div>
          <h1 className="text-3xl font-sans font-bold text-white">Event News & Updates</h1>
          <p className="text-zinc-400 mt-1 text-sm">Stay up to date with the latest changes and announcements.</p>
        </div>
      </div>

      {updates.length === 0 ? (
        <div className="p-12 border border-dashed border-[#2A2A2A] rounded-2xl text-center text-zinc-500">
          No news updates yet.
        </div>
      ) : (
        <div className="space-y-6">
          {updates.map(u => (
            <Card key={u.id} className="p-6 bg-[#131313] border border-[#2A2A2A] hover:border-[#c9ff00]/40 transition-all duration-300 shadow-md relative overflow-hidden group rounded-2xl">
              <div className="absolute top-0 left-0 w-1.5 h-full bg-[#c9ff00]"></div>
              <div className="flex justify-between items-start mb-2 pl-2">
                 <h4 className="font-bold text-white text-lg">{u.title}</h4>
                 <span className="text-xs font-semibold text-zinc-400 bg-[#1A1A1A] border border-[#2A2A2A] px-3 py-1.5 rounded-full">
                    {new Date(u.createdAt).toLocaleDateString()}
                 </span>
              </div>
              <p className="text-zinc-300 mt-2 pl-2 text-sm leading-relaxed">{u.description}</p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
