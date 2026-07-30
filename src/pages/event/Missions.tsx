import { useEffect, useState, FormEvent, useRef } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Event, Mission } from '@/src/types';
import { useAuth } from '@/src/lib/AuthContext';
import { db } from '@/src/lib/db';
import { Card, CardHeader, CardContent } from '@/src/components/ui/Card';
import { Badge } from '@/src/components/ui/Badge';
import { Button } from '@/src/components/ui/Button';
import { Scanner, IDetectedBarcode } from '@yudiel/react-qr-scanner';
import { QRCodeSVG } from 'qrcode.react';
import { Users, Coins, X, QrCode, Target } from 'lucide-react';
import { toast } from 'react-hot-toast';

export function Missions() {
  const { event, hasJoined, setHasJoined, isBanned } = useOutletContext<{ event: Event, hasJoined: boolean, setHasJoined: any, isBanned: boolean }>();
  const { user } = useAuth();
  
  const [missions, setMissions] = useState<any[]>([]);
  const [sortBy, setSortBy] = useState<'latest' | 'most_completed'>('latest');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [scanningMissionId, setScanningMissionId] = useState<string | null>(null);
  const scanningMissionIdRef = useRef<string | null>(null);
  const [qrModalMission, setQrModalMission] = useState<any | null>(null);

  const isCreator = event.creatorId === user?.id;

  useEffect(() => {
    loadMissions();
  }, [event.id, user, isCreator]);

  const loadMissions = async () => {
    if (user) {
      if (isCreator) {
        const dbMissions = await db.getCreatorMissions(event.id);
        setMissions(dbMissions);
      } else {
        const dbMissions = await db.getMissions(event.id, user.id);
        setMissions(dbMissions as any);
      }
    }
  };

  const startScanning = (missionId: string) => {
    if (event.status === 'Ended' || event.status === 'Canceled') {
      toast.error("Event is over. Missions can no longer be completed.");
      return;
    }
    if (!hasJoined) {
       toast.error("You must join the event first to complete missions.");
       return;
    }
    setScanningMissionId(missionId);
    scanningMissionIdRef.current = missionId;
  };

  const lastScanRef = useRef<number>(0);
  
  const handleScanResult = async (detectedCodes: IDetectedBarcode[]) => {
    if (detectedCodes.length > 0) {
      const activeId = scanningMissionIdRef.current;
      if (!activeId) return;
      
      const now = Date.now();
      if (now - lastScanRef.current < 1500) return; // Debounce scans

      const text = detectedCodes[0].rawValue;
      if (!text) return;
      
      lastScanRef.current = now;

      // Haptic feedback
      if ('vibrate' in navigator) {
        navigator.vibrate(200);
      }

      const expectedText = `MISSION_COMPLETION:${event.id}:${activeId}`;
      
      if (text.trim() === expectedText.trim()) {
        scanningMissionIdRef.current = null;
        setScanningMissionId(null);
        try {
          await db.completeMission(event.id, activeId, user!.id);
          loadMissions();
          toast.success("Mission completed successfully!");
        } catch (e: any) {
          toast.error(e.message);
        }
      } else {
         toast.error("Invalid QR Code for this mission.");
      }
    }
  };

  const sortedMissions = [...missions].sort((a, b) => {
    if (sortBy === 'most_completed' && isCreator) {
      return b.completionsCount - a.completionsCount;
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const handleAddMission = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (event.status === 'Ended' || event.status === 'Canceled') {
      toast.error("Event is over. New missions cannot be added.");
      return;
    }
    if (isSubmitting) return;
    setIsSubmitting(true);
    const form = e.currentTarget;
    const formData = new FormData(form);
    try {
      await db.addMission(
        event.id, user!.id,
        (formData.get('title') as string).trim(),
        (formData.get('description') as string).trim(),
        Number(formData.get('tokenReward')),
        true
      );
      form.reset();
      loadMissions();
      toast.success("Mission successfully saved! A news update has been sent to participants.");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-sans font-bold text-white">{isCreator ? 'Mission Performance' : 'Missions'}</h1>
          <p className="text-zinc-400 mt-2">{isCreator ? 'Manage and track how users are engaging with missions.' : 'Complete tasks to earn tokens for this event.'}</p>
        </div>
        {isCreator && (
          <div className="flex items-center space-x-2">
            <span className="text-sm font-medium text-zinc-400">Sort by:</span>
            <select className="bg-[#1A1A1A] border border-[#2A2A2A] text-sm rounded-xl px-3 py-2 text-white outline-none focus:ring-2 focus:ring-[#c9ff00]/20 cursor-pointer" value={sortBy} onChange={(e) => setSortBy(e.target.value as any)}>
              <option value="latest" className="bg-[#131313]">Latest Created</option>
              <option value="most_completed" className="bg-[#131313]">Most Completed</option>
            </select>
          </div>
        )}
      </div>

      {isCreator && event.status !== 'Ended' && event.status !== 'Canceled' && (
        <Card className="p-6 bg-[#131313] border border-[#2A2A2A] rounded-2xl">
          <h3 className="font-bold font-sans text-lg mb-4 text-white">Add New Mission</h3>
          <form onSubmit={handleAddMission} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">Mission Title</label>
              <input type="text" name="title" required className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#c9ff00] transition-all text-sm" placeholder="e.g., Follow us on Twitter"/>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">Description</label>
              <textarea name="description" required className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#c9ff00] transition-all text-sm" rows={2} placeholder="Instructions..."></textarea>
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">Token Reward</label>
              <input type="number" name="tokenReward" min="1" required className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#c9ff00] transition-all text-sm" placeholder="e.g., 50"/>
            </div>
            <div className="flex items-end justify-start">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Creating...' : 'Create Mission'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {(event.status === 'Ended' || event.status === 'Canceled') && !isCreator && (
        <div className="p-4 bg-red-950/20 text-red-400 rounded-xl border border-red-500/20 text-sm">
          This event has {event.status.toLowerCase()}. Missions are locked.
        </div>
      )}

      {sortedMissions.length === 0 ? (
        <div className="p-12 border border-dashed border-[#2A2A2A] rounded-2xl text-center text-zinc-500">No missions available yet.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sortedMissions.map(m => (
            <Card key={m.id} className="flex flex-col h-full bg-[#131313] border border-[#2A2A2A] rounded-2xl">
              <CardHeader className="pb-3 border-b border-[#2A2A2A] flex flex-row items-center justify-between">
                {isCreator ? (
                   <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">Mission</span>
                ) : (
                   <Badge variant={m.status === 'Completed' ? 'success' : 'default'}>{m.status}</Badge>
                )}
                <div className="font-bold text-[#c9ff00] font-sans">+{m.tokenReward} TKN</div>
              </CardHeader>
              <CardContent className="pt-4 flex-1 flex flex-col">
                <h3 className="font-bold font-sans text-lg mb-2 text-white">{m.title}</h3>
                <p className="text-zinc-400 text-sm flex-1 leading-relaxed">{m.description}</p>
                <div className="mt-6">
                  {isCreator ? (
                    <div className="pt-4 border-t border-[#2A2A2A] flex flex-col gap-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <span className="text-xs text-zinc-500 block mb-1 flex items-center"><Users size={12} className="mr-1"/> Completed</span>
                          <span className="font-bold text-white">{m.completionsCount}</span>
                        </div>
                        <div>
                          <span className="text-xs text-zinc-500 block mb-1 flex items-center"><Coins size={12} className="mr-1"/> Issued</span>
                          <span className="font-bold text-[#c9ff00]">{m.totalTokensEarned} TKN</span>
                        </div>
                      </div>
                      <div className="flex justify-center">
                        <Button variant="outline" onClick={() => setQrModalMission(m)}>
                          <QrCode className="mr-2" size={16} /> View QR Code
                        </Button>
                      </div>
                    </div>
                  ) : m.status === 'Completed' ? (
                    <div className="flex justify-center">
                      <Button variant="outline" className="text-emerald-400 bg-emerald-950/20 border-emerald-500/20 cursor-default" disabled>Completed</Button>
                    </div>
                  ) : (
                    <div className="flex justify-center">
                      <Button 
                        className={isBanned ? 'bg-danger/10 text-danger border border-danger hover:bg-danger/20 hover:text-danger hover:border-danger hover:cursor-not-allowed' : ''} 
                        onClick={() => {
                          if (!isBanned) startScanning(m.id);
                        }}
                        disabled={event.status === 'Ended' || m.status === 'Completed' || isBanned}
                      >
                        <QrCode className="mr-2" size={16} />
                        {isBanned ? 'Banned' : hasJoined ? 'Scan QR' : 'Join Event'}
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {qrModalMission && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <Card className="max-w-sm w-full relative bg-[#131313] border border-[#2A2A2A] rounded-2xl shadow-2xl">
            <button 
              className="absolute top-4 right-4 text-zinc-400 hover:text-white transition-all cursor-pointer hover:scale-110 active:scale-95"
              onClick={() => setQrModalMission(null)}
            >
              <X size={24} />
            </button>
            <CardHeader className="text-center pb-2 border-none">
              <h2 className="text-xl font-sans font-bold text-white">Mission QR Code</h2>
              <p className="text-sm text-zinc-400 mt-1">Show this to participants to let them complete "{qrModalMission.title}"</p>
            </CardHeader>
            <CardContent className="flex flex-col items-center p-8 pt-4">
              <div className="bg-white p-4 rounded-xl border border-zinc-200 shadow-sm inline-block">
                <QRCodeSVG 
                  value={`MISSION_COMPLETION:${event.id}:${qrModalMission.id}`} 
                  size={200}
                  level="Q"
                />
              </div>
              <div className="mt-6 flex items-center text-sm font-medium text-zinc-300 bg-[#1A1A1A] px-4 py-2 rounded-xl border border-[#2A2A2A]">
                <Target size={16} className="text-[#c9ff00] mr-2" />
                Reward: {qrModalMission.tokenReward} TKN
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {scanningMissionId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/95 backdrop-blur-md">
          <div className="max-w-md w-full relative">
            <button 
              className="absolute -top-12 right-0 text-white hover:text-zinc-300 bg-white/10 rounded-full p-2 transition-all cursor-pointer hover:scale-110 active:scale-95"
              onClick={() => {
                scanningMissionIdRef.current = null;
                setScanningMissionId(null);
              }}
            >
              <X size={24} />
            </button>
            <div className="text-center mb-6">
              <h2 className="text-2xl font-sans font-bold text-white">Scan QR Code</h2>
              <p className="text-zinc-400 mt-2">Scan the mission QR code to mark it as completed.</p>
            </div>
            <div className="bg-black rounded-2xl overflow-hidden border border-[#2A2A2A] aspect-square flex items-center justify-center">
              <Scanner 
                onScan={handleScanResult} 
                onError={(err) => toast.error(`Scanner error: ${err.message}`)}
                formats={['qr_code']}
                components={{
                   audio: true,
                   zoom: false,
                }}
                styles={{
                   container: { width: '100%', height: '100%', aspectRatio: '1/1' },
                   video: { objectFit: 'cover' }
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
