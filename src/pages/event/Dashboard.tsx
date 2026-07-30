import { useOutletContext, Link } from 'react-router-dom';
import { Event, TimelineItem, UserReferralInfo } from '@/src/types';
import { useAuth } from '@/src/lib/AuthContext';
import { useEffect, useState } from 'react';
import { db } from '@/src/lib/db';
import { Card, CardContent, CardHeader } from '@/src/components/ui/Card';
import { 
  Target, Wallet as WalletIcon, Gift, Trophy, ShieldCheck, 
  Settings, Users, Coins, CheckSquare, Share2, Bookmark, 
  BookmarkPlus, Clock, MapPin, Sparkles, Copy, Check, Loader2, Award,
  Megaphone, ArrowUpRight
} from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { Badge } from '@/src/components/ui/Badge';
import { toast } from 'react-hot-toast';

export function Dashboard() {
  const { event, hasJoined, setHasJoined, isBanned } = useOutletContext<{ event: Event, hasJoined: boolean, isBanned: boolean, setHasJoined: any }>();
  const { user } = useAuth();
  
  // Dashboard Metrics
  const [balance, setBalance] = useState(0);
  const [rank, setRank] = useState<number | null>(null);
  const [participantsCount, setParticipantsCount] = useState(0);
  const [totalTokensEarned, setTotalTokensEarned] = useState(0);
  const [missionsCompletedCount, setMissionsCompletedCount] = useState(0);
  
  // Custom Modules state
  const [updates, setUpdates] = useState<any[]>([]);
  const [timeline, setTimeline] = useState<TimelineItem[]>([]);
  const [referralInfo, setReferralInfo] = useState<UserReferralInfo | null>(null);
  const [generatingCode, setGeneratingCode] = useState(false);
  const [claimingIndex, setClaimingIndex] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  const isCreator = event.creatorId === user?.id;

  const loadData = async () => {
    if (user && event) {
      if (isCreator) {
        const stats = await db.getEventOverviewStats(event.id);
        setParticipantsCount(stats.participantsCount);
        setTotalTokensEarned(stats.totalTokensEarned);
        setMissionsCompletedCount(stats.missionsCompletedCount);
      } else if (hasJoined) {
        db.getWallet(event.id, user.id).then(w => setBalance(w.balance));
        db.getLeaderboard(event.id).then(lb => {
          const myRank = lb.find(l => l.userId === user.id)?.rank;
          setRank(myRank || null);
        });
        
        // Fetch or load existing referral settings
        db.getOrCreateUserReferralInfo(user.id, event.id).then(setReferralInfo).catch(console.error);
      }
      db.getEventUpdates(event.id).then(setUpdates);
      db.getEventTimeline(event.id).then(setTimeline);
    }
  };

  useEffect(() => {
    loadData();
  }, [user, event, isCreator, hasJoined]);

  const handleGenerateReferralCode = async () => {
    if (!user || !event) return;
    setGeneratingCode(true);
    try {
      const info = await db.getOrCreateUserReferralInfo(user.id, event.id);
      setReferralInfo(info);
      toast.success(`Referral code generated: ${info.referralCode}!`);
    } catch (err: any) {
      toast.error(err.message || "Failed to generate referral code");
    } finally {
      setGeneratingCode(false);
    }
  };

  const handleCopyLink = () => {
    if (!referralInfo) return;
    const refLink = `${window.location.origin}/events/${event.id}?ref=${referralInfo.referralCode}`;
    navigator.clipboard.writeText(refLink);
    setCopied(true);
    toast.success("Referral link copied!");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClaimReferralReward = async (tierIndex: number, tierName: string) => {
    if (!user || !event) return;
    setClaimingIndex(tierIndex);
    try {
      const tiers = db.getDefaultTiers();
      await db.claimReferralTier(user.id, event.id, tierIndex, tiers);
      toast.success(`Claimed reward: ${tierName}! 🎉`);
      
      // Reload stats & balance
      loadData();
    } catch (err: any) {
      toast.error(err.message || "Could not claim reward");
    } finally {
      setClaimingIndex(null);
    }
  };

  const cards = isCreator ? [
    { title: 'Total Participants', value: participantsCount.toString(), icon: Users, color: 'text-sky-400', bg: 'bg-sky-500/10 border border-sky-500/20' },
    { title: 'Tokens Earned by Users', value: totalTokensEarned.toString(), icon: Coins, color: 'text-[#c9ff00]', bg: 'bg-[#c9ff00]/10 border border-[#c9ff00]/20' },
    { title: 'Missions Completed', value: missionsCompletedCount.toString(), icon: CheckSquare, color: 'text-emerald-400', bg: 'bg-emerald-500/10 border border-emerald-500/20' },
  ] : [
    { title: 'My Tokens', value: hasJoined ? balance.toString() : '-', icon: WalletIcon, color: 'text-[#c9ff00]', bg: 'bg-[#c9ff00]/10 border border-[#c9ff00]/20' },
    { title: 'Leaderboard Rank', value: rank ? `#${rank}` : '-', icon: Trophy, color: 'text-amber-400', bg: 'bg-amber-500/10 border border-amber-500/20' },
  ];

  // Referral Tiers setup
  const referralTiers = [
    { min: 1, name: "Bronze Ambassador Badge", reward: "Digital Badge Item", type: "Badge" },
    { min: 3, name: "Silver Package (50 NOMAD)", reward: "50 Event Tokens", type: "Token" },
    { min: 5, name: "Gold Ambassador Package (150 NOMAD)", reward: "150 Event Tokens & VIP Certificate", type: "Token" }
  ];

  return (
    <div className="space-y-10 text-left">
      {/* 1. Overview Cards */}
      <div className={`grid grid-cols-1 ${isCreator ? 'md:grid-cols-3' : 'md:grid-cols-2'} gap-6`}>
        {cards.map(c => (
          <Card key={c.title} className="flex items-center p-6 border border-[#2A2A2A] bg-[#131313] rounded-2xl shadow-xl">
            <div className={`p-4 rounded-xl ${c.bg} ${c.color} mr-6 shrink-0`}>
              <c.icon size={32} />
            </div>
            <div>
              <p className="text-sm font-medium text-zinc-500">{c.title}</p>
              <h3 className="text-3xl font-sans font-bold text-white mt-1">{c.value}</h3>
            </div>
          </Card>
        ))}
      </div>

      {/* 2. Main Content Grid split into (Agenda/Feed) and (Referrals/Bookmarks) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left 2 Columns: Timeline and News Updates */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Interactive Event Timeline */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold font-sans text-white flex items-center gap-2">
                <Clock size={18} className="text-[#c9ff00]" />
                <span>Event Schedule & Agenda</span>
              </h3>
              <Badge className="bg-zinc-900 border border-zinc-800 text-zinc-400 font-mono text-[9px]">{timeline.length} SLOTS</Badge>
            </div>

            {timeline.length === 0 ? (
              <Card className="bg-[#131313]/40 border border-dashed border-[#2A2A2A] rounded-2xl p-8 text-center text-zinc-500 text-xs">
                No agenda timeline has been posted for this event yet.
              </Card>
            ) : (
              <Card className="bg-[#131313] border border-[#2A2A2A] rounded-2xl p-6">
                <div className="relative border-l-2 border-zinc-800/80 pl-5 ml-2.5 space-y-5">
                  {timeline.map((item) => (
                    <div key={item.id} className="relative text-xs">
                      {/* Node circle */}
                      <div className="absolute -left-[27px] top-1 w-2.5 h-2.5 rounded-full bg-[#c9ff00] border-2 border-black" />
                      
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono font-bold text-[#c9ff00] uppercase tracking-wider">{item.type}</span>
                          <span className="text-zinc-500">•</span>
                          <span className="text-zinc-400 font-medium">
                            {new Date(item.startTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                          </span>
                        </div>
                        <h4 className="font-bold text-white text-sm">{item.title}</h4>
                        {item.description && <p className="text-zinc-400 text-xs mt-0.5">{item.description}</p>}
                        
                        {item.location && (
                          <div className="flex items-center gap-1.5 text-[10px] text-zinc-500 mt-1.5">
                            <MapPin size={11} />
                            <span>{item.location}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </section>

          {/* Past Announcements & Updates Feed */}
          <section className="space-y-4 pt-4 border-t border-[#2A2A2A]/50">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold font-sans text-white flex items-center gap-2">
                <Megaphone size={18} className="text-[#c9ff00]" />
                <span>News & Broadcasting Feed</span>
              </h3>
              <Link to={`/events/${event.id}/news`} className="text-xs font-semibold text-[#c9ff00] hover:underline">View All</Link>
            </div>

            {updates.length === 0 ? (
              <p className="text-zinc-500 text-xs">No notifications or announcements have been broadcasted yet.</p>
            ) : (
              <div className="space-y-4">
                {updates.slice(0, 3).map(u => (
                  <Card key={u.id} className="p-5 border border-[#2A2A2A] bg-[#131313] hover:border-[#c9ff00]/40 transition-all duration-300 shadow-md relative overflow-hidden rounded-xl">
                    <div className="absolute top-0 left-0 w-1 h-full bg-[#c9ff00] rounded-l-md"></div>
                    <div className="flex justify-between items-start gap-4 mb-2">
                      <h4 className="font-bold text-white text-sm pl-2 leading-snug">{u.title}</h4>
                      <span className="text-[9px] text-zinc-500 font-mono shrink-0">{new Date(u.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p className="text-zinc-400 text-xs pl-2 leading-relaxed">{u.description}</p>
                  </Card>
                ))}
              </div>
            )}
          </section>

        </div>

        {/* Right 1 Column: Ambassador Hub or Creator Statistics */}
        <div className="space-y-8">
          
          {/* Ambassador Referrals Widget (Only for joined participants, if enabled) */}
          {!isCreator && hasJoined && (event.enableReferrals !== false) && (
            <section className="space-y-4">
              <h3 className="text-lg font-bold font-sans text-white flex items-center gap-2">
                <Share2 size={18} className="text-[#c9ff00]" />
                <span>Ambassador Program</span>
              </h3>
              
              {!referralInfo ? (
                <Card className="bg-[#131313] border border-[#2A2A2A] rounded-2xl p-6 text-center space-y-4">
                  <div className="p-3 bg-[#c9ff00]/10 border border-[#c9ff00]/20 rounded-full w-fit mx-auto text-[#c9ff00]">
                    <Sparkles size={24} />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-sm font-bold text-white">Join as an Ambassador</h4>
                    <p className="text-xs text-zinc-400 leading-normal">Generate your custom referral code to invite others, earn experience points, and claim premium rewards!</p>
                  </div>
                  <Button 
                    onClick={handleGenerateReferralCode}
                    disabled={generatingCode}
                    className="w-full bg-[#c9ff00] hover:bg-[#b1e500] text-black text-xs font-black h-10 rounded-xl"
                  >
                    {generatingCode ? 'Generating...' : 'Activate Ambassador Hub'}
                  </Button>
                </Card>
              ) : (
                <Card className="bg-[#131313] border border-[#2A2A2A] rounded-2xl p-5 space-y-5">
                  {/* Referral Code Display */}
                  <div className="space-y-2">
                    <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">My Affiliate Code</span>
                    <div className="flex gap-2 bg-[#1A1A1A] p-2 rounded-xl border border-[#2A2A2A]">
                      <span className="flex-1 font-mono font-bold text-sm text-[#c9ff00] flex items-center pl-2 uppercase">{referralInfo.referralCode}</span>
                      <Button 
                        size="icon" 
                        variant="outline"
                        onClick={handleCopyLink}
                        className="h-8 w-8 rounded-lg bg-black/40 border-[#2A2A2A]"
                      >
                        {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                      </Button>
                    </div>
                  </div>

                  {/* Summary performance clicks vs signups */}
                  <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#2A2A2A]/60">
                    <div className="bg-[#1A1A1A]/40 border border-[#2A2A2A]/40 rounded-xl p-3 text-center">
                      <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider block">Visits</span>
                      <span className="text-lg font-mono font-bold text-white block mt-0.5">{referralInfo.visitsCount || 0}</span>
                    </div>
                    <div className="bg-[#1A1A1A]/40 border border-[#2A2A2A]/40 rounded-xl p-3 text-center">
                      <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider block">Signups</span>
                      <span className="text-lg font-mono font-bold text-emerald-400 block mt-0.5">{referralInfo.conversionsCount || 0}</span>
                    </div>
                  </div>

                  {/* Milestones / Rewards tracker */}
                  <div className="space-y-3.5 pt-3 border-t border-[#2A2A2A]/60 text-xs">
                    <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">Affiliate Tiers & Rewards</span>
                    <div className="space-y-2.5">
                      {referralTiers.map((tier, idx) => {
                        const conversions = referralInfo.conversionsCount || 0;
                        const isUnlocked = conversions >= tier.min;
                        const isClaimed = referralInfo.claimedTierIndices?.includes(idx);
                        
                        return (
                          <div 
                            key={idx} 
                            className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                              isClaimed 
                                ? 'bg-zinc-900/40 border-zinc-800/40 opacity-60' 
                                : isUnlocked 
                                  ? 'bg-[#c9ff00]/5 border-[#c9ff00]/20' 
                                  : 'bg-[#1A1A1A]/20 border-zinc-850/40'
                            }`}
                          >
                            <div className="space-y-0.5">
                              <span className={`text-[9px] font-bold tracking-wider uppercase block ${
                                isUnlocked ? 'text-[#c9ff00]' : 'text-zinc-500'
                              }`}>
                                {tier.min} Signup{tier.min > 1 ? 's' : ''}
                              </span>
                              <h5 className="font-bold text-white text-xs">{tier.name}</h5>
                              <p className="text-[10px] text-zinc-500">{tier.reward}</p>
                            </div>
                            
                            {isClaimed ? (
                              <span className="text-[10px] text-zinc-600 font-mono font-bold flex items-center gap-1">
                                <Check size={11} /> CLAIMED
                              </span>
                            ) : isUnlocked ? (
                              <Button
                                size="sm"
                                disabled={claimingIndex !== null}
                                onClick={() => handleClaimReferralReward(idx, tier.name)}
                                className="bg-[#c9ff00] hover:bg-[#b1e500] text-black font-extrabold h-7 px-2.5 rounded-lg text-[10px] tracking-wide shrink-0"
                              >
                                {claimingIndex === idx ? 'Claiming...' : 'CLAIM REWARD'}
                              </Button>
                            ) : (
                              <span className="text-[9px] font-mono text-zinc-600 font-bold bg-[#1A1A1A] border border-[#2A2A2A]/40 px-2 py-1 rounded-md shrink-0 uppercase">
                                LOCKED
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </Card>
              )}
            </section>
          )}

          {/* Quick Creator statistics on right column if user is Creator */}
          {isCreator && (
            <section className="space-y-4">
              <h3 className="text-lg font-bold font-sans text-white flex items-center gap-2">
                <Settings size={18} className="text-[#c9ff00]" />
                <span>Organizer Dashboard</span>
              </h3>
              <Card className="bg-[#131313] border border-[#2A2A2A] rounded-2xl p-5 space-y-4 text-xs">
                <p className="text-zinc-400 leading-relaxed">You are recognized as the owner and host of this experience. Manage timeline, agendas, registrations, and publish updates in real-time.</p>
                <Link to={`/events/${event.id}/manage`} className="block flex justify-start">
                  <Button className="bg-[#c9ff00] hover:bg-[#b1e500] text-black font-bold h-10 rounded-xl flex items-center justify-center gap-1.5">
                    <span>Manage Settings</span>
                    <ArrowUpRight size={14} />
                  </Button>
                </Link>
              </Card>
            </section>
          )}

        </div>

      </div>
    </div>
  );
}
