import React, { useState, useEffect, FormEvent } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Event, EventRegistration, EventCoordinator, TimelineItem, EventUpdate, TimelineItemType, UpdateType, UserReferralInfo, User, EventTeam, Mission, Reward } from '@/src/types';
import { useAuth } from '@/src/lib/AuthContext';
import { db } from '@/src/lib/db';
import { Card, CardHeader, CardContent } from '@/src/components/ui/Card';
import { Button } from '@/src/components/ui/Button';
import { Badge } from '@/src/components/ui/Badge';
import { toast } from 'react-hot-toast';
import { 
  Settings, Users, Calendar, Megaphone, Share2, ShieldAlert, 
  Plus, Trash2, Check, X, Shield, Clock, MapPin, Sparkles, 
  UserPlus, Loader2, Award, ArrowLeft, Search, Filter,
  DollarSign, CheckCircle, Ban, UserX, Eye, Info, Layers, RefreshCw, FileText,
  ChevronDown
} from 'lucide-react';
import { cn } from '@/src/lib/utils';

type TabType = 
  | 'overview' 
  | 'registration' 
  | 'participants' 
  | 'teams' 
  | 'timeline' 
  | 'missions' 
  | 'rewards' 
  | 'coordinators' 
  | 'announcements' 
  | 'referrals' 
  | 'payments' 
  | 'settings';

export function Manage() {
  const { eventId } = useParams<{ eventId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [event, setEvent] = useState<Event | null>(null);
  const [loadingEvent, setLoadingEvent] = useState(true);
  const [isCoordinator, setIsCoordinator] = useState(false);
  const [isCreator, setIsCreator] = useState(false);
  
  // 12 Operational Hub Tabs
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [isTabDropdownOpen, setIsTabDropdownOpen] = useState(false);

  // Tab Loading States
  const [loadingRegs, setLoadingRegs] = useState(false);
  const [loadingTeams, setLoadingTeams] = useState(false);
  const [loadingCoords, setLoadingCoords] = useState(false);
  const [loadingTimeline, setLoadingTimeline] = useState(false);
  const [loadingUpdates, setLoadingUpdates] = useState(false);
  const [loadingReferrals, setLoadingReferrals] = useState(false);
  const [loadingMissions, setLoadingMissions] = useState(false);
  const [loadingRewards, setLoadingRewards] = useState(false);

  // Core Event Details State
  const [status, setStatus] = useState<'Draft' | 'Upcoming' | 'Live' | 'Ended' | 'Canceled'>('Draft');
  const [editName, setEditName] = useState('');
  const [editShortName, setEditShortName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editImageUrl, setEditImageUrl] = useState('');
  const [editBannerUrl, setEditBannerUrl] = useState('');
  const [editLogoUrl, setEditLogoUrl] = useState('');
  const [editStartDate, setEditStartDate] = useState('');
  const [editEndDate, setEditEndDate] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editTags, setEditTags] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [isUpdatingDetails, setIsUpdatingDetails] = useState(false);

  // Registrations & Participants state
  const [registrations, setRegistrations] = useState<{ registration: EventRegistration; user: User }[]>([]);
  const [bannedUsers, setBannedUsers] = useState<any[]>([]);
  const [participantSearch, setParticipantSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Approved' | 'Pending' | 'Rejected' | 'Cancelled'>('All');
  const [selectedUserDetail, setSelectedUserDetail] = useState<{ registration: EventRegistration; user: User } | null>(null);

  // Teams state
  const [teams, setTeams] = useState<{ team: EventTeam; leader: User; members: User[] }[]>([]);

  // Coordinators state
  const [coordinators, setCoordinators] = useState<any[]>([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [coordPerms, setCoordPerms] = useState({
    manageParticipants: true,
    manageMissions: true,
    manageRewards: true,
    manageTimeline: true,
    publishUpdates: true,
    checkInParticipants: true,
    approveRegistrations: true
  });

  // Timeline state
  const [timelineItems, setTimelineItems] = useState<TimelineItem[]>([]);
  const [timelineForm, setTimelineForm] = useState({
    title: '',
    description: '',
    type: 'Session' as TimelineItemType,
    location: '',
    startTime: '',
    endTime: ''
  });

  // Updates / Announcements state
  const [updates, setUpdates] = useState<EventUpdate[]>([]);
  const [announcementForm, setAnnouncementForm] = useState({
    title: '',
    description: '',
    type: 'General' as UpdateType,
  });

  // Referrals state
  const [referrals, setReferrals] = useState<(UserReferralInfo & { user: any })[]>([]);

  // Missions & Rewards state
  const [missions, setMissions] = useState<Mission[]>([]);
  const [newMission, setNewMission] = useState({ title: '', description: '', tokenReward: 100 });
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [newReward, setNewReward] = useState({ name: '', description: '', tokenCost: 150, inventory: 20 });

  // Dialog State
  const [confirmAction, setConfirmAction] = useState<{ type: 'status' | 'ban', payload: any, message: string } | null>(null);

  const loadEvent = async () => {
    if (!eventId) return;
    try {
      const e = await db.getEvent(eventId);
      if (e) {
        setEvent(e);
        setIsCreator(e.creatorId === user?.id);
        setStatus(e.status);
        setEditName(e.name);
        setEditShortName(e.shortName || '');
        setEditDescription(e.description);
        setEditImageUrl(e.imageUrl || '');
        setEditBannerUrl(e.bannerUrl || '');
        setEditLogoUrl(e.logoUrl || '');
        setEditStartDate(e.startDate ? new Date(e.startDate).toISOString().slice(0, 16) : '');
        setEditEndDate(e.endDate ? new Date(e.endDate).toISOString().slice(0, 16) : '');
        setEditCategory(e.category || '');
        setEditTags(e.tags?.join(', ') || '');
        setEditLocation(e.locationAddress || '');

        if (user) {
          const coords = await db.getEventCoordinators(eventId);
          const acceptedCoord = coords.find(c => c.coordinator.userId === user.id && c.coordinator.status === 'Accepted');
          setIsCoordinator(!!acceptedCoord);
        }
      } else {
        toast.error("Event not found");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingEvent(false);
    }
  };

  useEffect(() => {
    let unsub: (() => void) | null = null;
    if (eventId && user) {
      loadEvent();
      unsub = db.subscribeToEvent(eventId, (updated) => {
        if (updated) {
          setEvent(updated);
          setStatus(updated.status);
        }
      });
    }
    return () => {
      if (unsub) unsub();
    };
  }, [eventId, user]);

  // Load Data Depending on Active Tab
  const loadRegistrations = async () => {
    if (!event) return;
    setLoadingRegs(true);
    try {
      const regs = await db.getEventRegistrations(event.id);
      setRegistrations(regs);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingRegs(false);
    }
  };

  const loadTeams = async () => {
    if (!event) return;
    setLoadingTeams(true);
    try {
      const t = await db.getEventTeams(event.id);
      setTeams(t);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingTeams(false);
    }
  };

  const loadCoordinators = async () => {
    if (!event) return;
    setLoadingCoords(true);
    try {
      const coords = await db.getEventCoordinators(event.id);
      setCoordinators(coords);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingCoords(false);
    }
  };

  const loadTimeline = async () => {
    if (!event) return;
    setLoadingTimeline(true);
    try {
      const items = await db.getEventTimeline(event.id);
      setTimelineItems(items);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingTimeline(false);
    }
  };

  const loadUpdates = async () => {
    if (!event) return;
    setLoadingUpdates(true);
    try {
      const u = await db.getEventUpdates(event.id);
      setUpdates(u);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingUpdates(false);
    }
  };

  const loadReferrals = async () => {
    if (!event) return;
    setLoadingReferrals(true);
    try {
      const refs = await db.getEventReferralLeaderboard(event.id);
      setReferrals(refs);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingReferrals(false);
    }
  };

  const loadMissions = async () => {
    if (!event) return;
    setLoadingMissions(true);
    try {
      const m = await db.getMissions(event.id);
      setMissions(m);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingMissions(false);
    }
  };

  const loadRewards = async () => {
    if (!event) return;
    setLoadingRewards(true);
    try {
      const r = await db.getRewards(event.id);
      setRewards(r);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingRewards(false);
    }
  };

  useEffect(() => {
    if (!event) return;
    db.getBannedUsers(event.id).then(setBannedUsers).catch(console.error);

    if (activeTab === 'registrations' || activeTab === 'participants' || activeTab === 'overview') loadRegistrations();
    if (activeTab === 'teams') loadTeams();
    if (activeTab === 'coordinators') loadCoordinators();
    if (activeTab === 'timeline') loadTimeline();
    if (activeTab === 'announcements') loadUpdates();
    if (activeTab === 'referrals') loadReferrals();
    if (activeTab === 'missions') loadMissions();
    if (activeTab === 'rewards') loadRewards();
  }, [event?.id, activeTab]);

  // Actions
  const handleUpdateSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!event || !user) return;
    setIsUpdatingDetails(true);
    try {
      await db.updateEventDetails(event.id, user.id, {
        name: editName,
        shortName: editShortName,
        description: editDescription,
        imageUrl: editImageUrl || undefined,
        bannerUrl: editBannerUrl || undefined,
        logoUrl: editLogoUrl || undefined,
        startDate: editStartDate ? new Date(editStartDate).toISOString() : event.startDate,
        endDate: editEndDate ? new Date(editEndDate).toISOString() : event.endDate,
        category: editCategory,
        tags: editTags.split(',').map(t => t.trim()).filter(Boolean),
        locationAddress: editLocation || undefined
      });
      toast.success("Event configuration saved successfully!");
      loadEvent();
    } catch (err: any) {
      toast.error(err.message || "Failed to update event.");
    } finally {
      setIsUpdatingDetails(false);
    }
  };

  const executeStatusChange = async (newStatus: any) => {
    if (!event || !user) return;
    try {
      const updated = await db.setEventStatus(event.id, newStatus, user.id);
      setStatus(updated.status);
      toast.success(`Event status updated to ${updated.status}.`);
      loadEvent();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const handleApproveRegistration = async (regId: string) => {
    if (!user) return;
    try {
      await db.updateRegistrationStatus(regId, 'Approved', user.id);
      toast.success("Participant approved!");
      loadRegistrations();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleRejectRegistration = async (regId: string) => {
    if (!user) return;
    try {
      await db.updateRegistrationStatus(regId, 'Rejected', user.id);
      toast.success("Participant registration declined.");
      loadRegistrations();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleBanUser = async (targetUserId: string) => {
    if (!event || !window.confirm("Are you sure you want to ban this user from the event?")) return;
    try {
      await db.banUser(event.id, targetUserId, "Violation of event code of conduct");
      toast.success("User banned from event.");
      loadRegistrations();
      db.getBannedUsers(event.id).then(setBannedUsers);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleCreateMission = async (e: FormEvent) => {
    e.preventDefault();
    if (!event || !user || !newMission.title) return;
    try {
      await db.createMission(event.id, user.id, newMission.title, newMission.description, newMission.tokenReward);
      toast.success("Mission created!");
      setNewMission({ title: '', description: '', tokenReward: 100 });
      loadMissions();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleCreateReward = async (e: FormEvent) => {
    e.preventDefault();
    if (!event || !user || !newReward.name) return;
    try {
      await db.createReward(event.id, user.id, newReward.name, newReward.description, newReward.tokenCost, newReward.inventory);
      toast.success("Reward item added!");
      setNewReward({ name: '', description: '', tokenCost: 150, inventory: 20 });
      loadRewards();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleInviteCoordinator = async (e: FormEvent) => {
    e.preventDefault();
    if (!event || !user || !inviteEmail.trim()) return;
    try {
      await db.inviteCoordinator(event.id, inviteEmail.trim(), coordPerms, user.id);
      toast.success(`Invitation dispatched to ${inviteEmail}!`);
      setInviteEmail('');
      loadCoordinators();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleAddTimelineItem = async (e: FormEvent) => {
    e.preventDefault();
    if (!event || !user || !timelineForm.title) return;
    try {
      await db.createTimelineItem(
        event.id,
        timelineForm.type,
        timelineForm.title,
        timelineForm.description,
        timelineForm.location || event.locationAddress || 'Main Venue',
        timelineForm.startTime,
        timelineForm.endTime
      );
      toast.success("Timeline agenda entry added!");
      setTimelineForm({ title: '', description: '', type: 'Session', location: '', startTime: '', endTime: '' });
      loadTimeline();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handlePublishAnnouncement = async (e: FormEvent) => {
    e.preventDefault();
    if (!event || !user || !announcementForm.title) return;
    try {
      await db.publishEventUpdate(event.id, announcementForm.title, announcementForm.description, announcementForm.type, user.id);
      toast.success("Broadcast announcement sent!");
      setAnnouncementForm({ title: '', description: '', type: 'General' });
      loadUpdates();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  // Filtered Participants List
  const filteredParticipants = registrations.filter(r => {
    const nameMatch = r.user.name.toLowerCase().includes(participantSearch.toLowerCase()) || r.user.email.toLowerCase().includes(participantSearch.toLowerCase());
    const statusMatch = statusFilter === 'All' ? true : r.registration.status === statusFilter;
    return nameMatch && statusMatch;
  });

  if (loadingEvent) {
    return (
      <div className="min-h-[400px] flex flex-col items-center justify-center text-zinc-400">
        <Loader2 className="animate-spin text-[#c9ff00] mb-4" size={32} />
        <span className="text-sm font-medium">Loading Operations Center...</span>
      </div>
    );
  }

  if (!event || (!isCreator && !isCoordinator)) {
    return (
      <div className="min-h-[400px] flex flex-col items-center justify-center text-zinc-400 p-6 text-center">
        <ShieldAlert className="text-red-500 mb-4" size={32} />
        <span className="text-sm font-medium block max-w-md">Access Restricted. You do not have organizer permissions for this event.</span>
        <Button onClick={() => navigate('/')} className="mt-4 bg-[#c9ff00] text-black font-bold text-xs h-9 px-4 rounded-xl">
          Return to Explore
        </Button>
      </div>
    );
  }

  const publicUrl = `${window.location.origin}/events/${event.id}`;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#2A2A2A] pb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[#c9ff00] font-mono text-xs uppercase tracking-widest font-bold">Event Operations Hub</span>
            <Badge className="bg-[#c9ff00]/10 text-[#c9ff00] border-[#c9ff00]/30 font-mono text-[10px]">{status}</Badge>
          </div>
          <h1 className="text-3xl font-extrabold text-white font-sans mt-1 flex items-center gap-3">
            {event.name}
          </h1>
          <p className="text-xs text-zinc-400 mt-1 font-mono">Event ID: {event.id} • Managed by {isCreator ? 'Owner' : 'Coordinator'}</p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => {
              navigator.clipboard.writeText(publicUrl);
              toast.success("Event link copied to clipboard!");
            }}
            className="px-3.5 py-2 bg-[#1A1A1A] hover:bg-[#252525] border border-[#2A2A2A] text-white text-xs font-medium rounded-xl flex items-center gap-2"
          >
            <Share2 size={14} className="text-[#c9ff00]" /> Copy Link
          </button>
          <Link
            to={`/events/${event.id}`}
            className="px-4 py-2 bg-[#c9ff00] hover:bg-[#b8e600] text-black font-bold text-xs rounded-xl flex items-center gap-1.5 shadow"
          >
            View Public Page <ArrowLeft size={14} className="rotate-180" />
          </Link>
        </div>
      </div>

      {/* 12 Operational Tabs Navigation Bar */}
      {/* Desktop tabs */}
      <div className="hidden lg:block overflow-x-auto pb-2 scrollbar-none border-b border-[#2A2A2A]">
        <div className="flex items-center gap-2 min-w-max">
          {[
            { id: 'overview', label: 'Overview', icon: Info },
            { id: 'registration', label: 'Registration', icon: FileText },
            { id: 'participants', label: 'Participants', icon: Users, badge: registrations.length },
            { id: 'teams', label: 'Teams', icon: Layers, badge: teams.length },
            { id: 'timeline', label: 'Timeline', icon: Calendar },
            { id: 'missions', label: 'Missions', icon: Award },
            { id: 'rewards', label: 'Rewards', icon: Sparkles },
            { id: 'coordinators', label: 'Coordinators', icon: Shield, badge: coordinators.length },
            { id: 'announcements', label: 'Announcements', icon: Megaphone },
            { id: 'referrals', label: 'Referrals', icon: Share2 },
            { id: 'payments', label: 'Payments', icon: DollarSign },
            { id: 'settings', label: 'Settings', icon: Settings }
          ].map(tab => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as TabType)}
                className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-mono transition-all border cursor-pointer ${
                  active 
                    ? 'bg-[#c9ff00] text-black font-bold border-[#c9ff00] shadow-md' 
                    : 'bg-[#131313] text-zinc-400 border-[#2A2A2A] hover:text-white hover:border-zinc-700'
                }`}
              >
                <Icon size={14} className={active ? 'text-black' : 'text-[#c9ff00]'} />
                <span>{tab.label}</span>
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${active ? 'bg-black text-[#c9ff00]' : 'bg-[#2A2A2A] text-zinc-300'}`}>
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mobile Custom Dropdown Tabs */}
      <div className="block lg:hidden pb-2 relative z-20">
        <button
          onClick={() => setIsTabDropdownOpen(!isTabDropdownOpen)}
          className="w-full flex items-center justify-between bg-[#131313] border border-[#2A2A2A] text-white rounded-xl px-4 py-3 text-sm font-sans font-bold hover:border-[#c9ff00]/40 transition-all cursor-pointer shadow-sm animate-none"
        >
          <div className="flex items-center gap-2.5">
            {(() => {
              const tabList = [
                { id: 'overview', label: 'Overview', icon: Info },
                { id: 'registration', label: 'Registration', icon: FileText },
                { id: 'participants', label: 'Participants', icon: Users, badge: registrations.length },
                { id: 'teams', label: 'Teams', icon: Layers, badge: teams.length },
                { id: 'timeline', label: 'Timeline', icon: Calendar },
                { id: 'missions', label: 'Missions', icon: Award },
                { id: 'rewards', label: 'Rewards', icon: Sparkles },
                { id: 'coordinators', label: 'Coordinators', icon: Shield, badge: coordinators.length },
                { id: 'announcements', label: 'Announcements', icon: Megaphone },
                { id: 'referrals', label: 'Referrals', icon: Share2 },
                { id: 'payments', label: 'Payments', icon: DollarSign },
                { id: 'settings', label: 'Settings', icon: Settings }
              ];
              const activeTabItem = tabList.find(tab => activeTab === tab.id) || tabList[0];
              const ActiveIcon = activeTabItem.icon;
              return (
                <>
                  <ActiveIcon size={16} className="text-[#c9ff00]" />
                  <span className="font-sans text-sm font-bold">{activeTabItem.label}</span>
                  {activeTabItem.badge !== undefined && activeTabItem.badge > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-[#c9ff00]/10 text-[#c9ff00] border border-[#c9ff00]/25">
                      {activeTabItem.badge}
                    </span>
                  )}
                </>
              );
            })()}
          </div>
          <ChevronDown size={16} className={cn("text-zinc-400 transition-transform duration-200", isTabDropdownOpen && "rotate-180")} />
        </button>

        {isTabDropdownOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setIsTabDropdownOpen(false)} />
            <div className="absolute top-[calc(100%+6px)] left-0 right-0 bg-[#131313] border border-[#2A2A2A] rounded-xl shadow-2xl p-1.5 z-50 space-y-0.5 max-h-72 overflow-y-auto scrollbar-none">
              {[
                { id: 'overview', label: 'Overview', icon: Info },
                { id: 'registration', label: 'Registration', icon: FileText },
                { id: 'participants', label: 'Participants', icon: Users, badge: registrations.length },
                { id: 'teams', label: 'Teams', icon: Layers, badge: teams.length },
                { id: 'timeline', label: 'Timeline', icon: Calendar },
                { id: 'missions', label: 'Missions', icon: Award },
                { id: 'rewards', label: 'Rewards', icon: Sparkles },
                { id: 'coordinators', label: 'Coordinators', icon: Shield, badge: coordinators.length },
                { id: 'announcements', label: 'Announcements', icon: Megaphone },
                { id: 'referrals', label: 'Referrals', icon: Share2 },
                { id: 'payments', label: 'Payments', icon: DollarSign },
                { id: 'settings', label: 'Settings', icon: Settings }
              ].map(tab => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setActiveTab(tab.id as TabType);
                      setIsTabDropdownOpen(false);
                    }}
                    className={cn(
                      "w-full flex items-center justify-between px-3.5 py-3 rounded-lg text-xs font-semibold text-left transition-all cursor-pointer",
                      active 
                        ? "bg-[#c9ff00] text-black font-extrabold" 
                        : "text-zinc-400 hover:bg-zinc-900 hover:text-white"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <Icon size={15} className={active ? "text-black" : "text-[#c9ff00]"} />
                      <span>{tab.label}</span>
                    </div>
                    {tab.badge !== undefined && tab.badge > 0 && (
                      <span className={cn("px-1.5 py-0.2 rounded-full text-[10px] font-bold", active ? "bg-black text-[#c9ff00]" : "bg-[#2A2A2A] text-zinc-300")}>
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* TAB CONTENT AREA */}
      <div className="space-y-6">
        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="bg-[#131313] border-[#2A2A2A] p-5 rounded-2xl">
                <span className="text-xs text-zinc-400 font-mono block">Total Registrations</span>
                <span className="text-3xl font-extrabold text-white mt-1 block">{registrations.length}</span>
                <span className="text-[11px] text-[#c9ff00] font-mono mt-2 block">Cap: {event.maxSeats || event.registrationConfig?.maxRegistrations || 'Unlimited'}</span>
              </Card>

              <Card className="bg-[#131313] border-[#2A2A2A] p-5 rounded-2xl">
                <span className="text-xs text-zinc-400 font-mono block">Approved Attendees</span>
                <span className="text-3xl font-extrabold text-emerald-400 mt-1 block">
                  {registrations.filter(r => r.registration.status === 'Approved').length}
                </span>
                <span className="text-[11px] text-zinc-400 font-mono mt-2 block">
                  Pending: {registrations.filter(r => r.registration.status === 'Pending').length}
                </span>
              </Card>

              <Card className="bg-[#131313] border-[#2A2A2A] p-5 rounded-2xl">
                <span className="text-xs text-zinc-400 font-mono block">Active Teams</span>
                <span className="text-3xl font-extrabold text-white mt-1 block">{teams.length}</span>
                <span className="text-[11px] text-zinc-400 font-mono mt-2 block">Group Mode: {event.registrationConfig?.regType || 'Solo + Group'}</span>
              </Card>

              <Card className="bg-[#131313] border-[#2A2A2A] p-5 rounded-2xl">
                <span className="text-xs text-zinc-400 font-mono block">Coordinators</span>
                <span className="text-3xl font-extrabold text-white mt-1 block">{coordinators.length}</span>
                <span className="text-[11px] text-zinc-400 font-mono mt-2 block">Banned Users: {bannedUsers.length}</span>
              </Card>
            </div>

            {/* Quick Actions Panel */}
            <Card className="bg-[#131313] border-[#2A2A2A] p-6 rounded-2xl space-y-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider text-[#c9ff00]">Quick Operational Controls</h3>
              <div className="flex flex-wrap gap-3">
                {['Upcoming', 'Live', 'Ended', 'Canceled'].map(s => (
                  <Button
                    key={s}
                    onClick={() => executeStatusChange(s)}
                    disabled={status === s}
                    className={`text-xs font-bold px-4 py-2 rounded-xl ${
                      status === s 
                        ? 'bg-[#c9ff00] text-black' 
                        : 'bg-[#1A1A1A] border border-[#2A2A2A] text-zinc-300 hover:text-white'
                    }`}
                  >
                    Set Status: {s}
                  </Button>
                ))}
              </div>
            </Card>
          </div>
        )}

        {/* TAB 2: REGISTRATION */}
        {activeTab === 'registration' && (
          <Card className="bg-[#131313] border-[#2A2A2A] p-6 rounded-2xl space-y-6">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <FileText className="text-[#c9ff00]" size={18} />
              Registration Configuration
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
              <div className="p-4 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl space-y-2">
                <span className="text-xs text-zinc-400 font-mono block">Registration Mode</span>
                <span className="font-bold text-white block">{event.registrationConfig?.regType || 'Solo + Group'}</span>
                <p className="text-xs text-zinc-400">Min Team: {event.registrationConfig?.minTeamSize || 1} • Max Team: {event.registrationConfig?.maxTeamSize || 4}</p>
              </div>

              <div className="p-4 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl space-y-2">
                <span className="text-xs text-zinc-400 font-mono block">Approval Policy</span>
                <span className="font-bold text-white block">{event.registrationConfig?.approvalRequired ? 'Manual Organizer Approval' : 'Automatic Approval'}</span>
                <p className="text-xs text-zinc-400">Waitlist Enabled: {event.registrationConfig?.waitlistEnabled ? 'Yes' : 'No'}</p>
              </div>

              <div className="p-4 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl space-y-2">
                <span className="text-xs text-zinc-400 font-mono block">Registration Closes</span>
                <span className="font-bold text-white font-mono block">{event.registrationConfig?.registrationCloses || event.endDate}</span>
              </div>

              <div className="p-4 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl space-y-2">
                <span className="text-xs text-zinc-400 font-mono block">Maximum Attendees</span>
                <span className="font-bold text-[#c9ff00] text-lg font-mono block">{event.maxSeats || event.registrationConfig?.maxRegistrations || 250}</span>
              </div>
            </div>
          </Card>
        )}

        {/* TAB 3: PARTICIPANTS */}
        {activeTab === 'participants' && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              {/* Search & Status Filters */}
              <div className="relative w-full md:w-80">
                <Search className="absolute left-3.5 top-3 text-zinc-500" size={16} />
                <input 
                  type="text" 
                  placeholder="Search participants by name or email..." 
                  value={participantSearch}
                  onChange={(e) => setParticipantSearch(e.target.value)}
                  className="w-full pl-10 pr-4 h-10 bg-[#131313] border border-[#2A2A2A] rounded-xl text-xs text-white focus:outline-none focus:border-[#c9ff00]"
                />
              </div>

              <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto">
                {['All', 'Approved', 'Pending', 'Rejected', 'Cancelled'].map(st => (
                  <button
                    key={st}
                    onClick={() => setStatusFilter(st as any)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all border ${
                      statusFilter === st 
                        ? 'bg-[#c9ff00] text-black font-bold border-[#c9ff00]' 
                        : 'bg-[#131313] text-zinc-400 border-[#2A2A2A] hover:text-white'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Participants Table */}
            <Card className="bg-[#131313] border-[#2A2A2A] rounded-2xl overflow-hidden">
              {loadingRegs ? (
                <div className="p-8 text-center text-zinc-400">
                  <Loader2 className="animate-spin text-[#c9ff00] mx-auto mb-2" size={24} />
                  Fetching participant list...
                </div>
              ) : filteredParticipants.length === 0 ? (
                <div className="p-8 text-center text-zinc-500 text-xs font-mono">
                  No matching participants found.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-zinc-300">
                    <thead className="bg-[#1A1A1A] border-b border-[#2A2A2A] text-[11px] font-mono text-zinc-400 uppercase">
                      <tr>
                        <th className="p-4">Participant</th>
                        <th className="p-4">Type</th>
                        <th className="p-4">Status</th>
                        <th className="p-4">Payment</th>
                        <th className="p-4">Registered Date</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#2A2A2A]">
                      {filteredParticipants.map(({ registration, user: itemUser }) => (
                        <tr key={registration.id} className="hover:bg-[#1A1A1A]/50 transition-colors">
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <img src={itemUser.avatarUrl} alt="" className="w-8 h-8 rounded-full border border-[#2A2A2A]" />
                              <div>
                                <span className="font-bold text-white block">{itemUser.name}</span>
                                <span className="text-[10px] text-zinc-500 font-mono">{itemUser.email}</span>
                              </div>
                            </div>
                          </td>
                          <td className="p-4 font-mono">{registration.registrationType}</td>
                          <td className="p-4">
                            <Badge className={
                              registration.status === 'Approved' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' :
                              registration.status === 'Pending' ? 'bg-amber-500/10 text-amber-400 border-amber-500/30' :
                              'bg-red-500/10 text-red-400 border-red-500/30'
                            }>
                              {registration.status}
                            </Badge>
                          </td>
                          <td className="p-4 font-mono text-xs">{registration.paymentStatus}</td>
                          <td className="p-4 font-mono text-zinc-400">{new Date(registration.createdAt).toLocaleDateString()}</td>
                          <td className="p-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              {registration.status !== 'Approved' && (
                                <button
                                  onClick={() => handleApproveRegistration(registration.id)}
                                  className="p-1.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded-lg hover:bg-emerald-500/20"
                                  title="Approve"
                                >
                                  <Check size={14} />
                                </button>
                              )}
                              {registration.status !== 'Rejected' && (
                                <button
                                  onClick={() => handleRejectRegistration(registration.id)}
                                  className="p-1.5 bg-red-500/10 text-red-400 border border-red-500/30 rounded-lg hover:bg-red-500/20"
                                  title="Decline"
                                >
                                  <X size={14} />
                                </button>
                              )}
                              <button
                                onClick={() => handleBanUser(itemUser.id)}
                                className="p-1.5 bg-zinc-800 text-zinc-400 border border-[#2A2A2A] rounded-lg hover:text-red-400"
                                title="Ban User"
                              >
                                <Ban size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </div>
        )}

        {/* TAB 4: TEAMS */}
        {activeTab === 'teams' && (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Layers className="text-[#c9ff00]" size={18} />
              Registered Event Teams ({teams.length})
            </h3>
            {teams.length === 0 ? (
              <Card className="bg-[#131313] border-[#2A2A2A] p-8 text-center text-zinc-500 font-mono text-xs">
                No teams have been formed for this event yet.
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {teams.map(({ team, leader, members }) => (
                  <Card key={team.id} className="bg-[#131313] border-[#2A2A2A] p-5 rounded-2xl space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-base font-bold text-white">{team.name}</h4>
                      <Badge className="bg-[#c9ff00]/10 text-[#c9ff00] border-[#c9ff00]/30 font-mono">{members.length + 1} Members</Badge>
                    </div>
                    <p className="text-xs text-zinc-400">Leader: <span className="text-white font-bold">{leader.name}</span> ({leader.email})</p>
                    <div className="space-y-1 border-t border-[#2A2A2A] pt-2">
                      <span className="text-[10px] text-zinc-500 uppercase font-mono block">Roster</span>
                      <div className="flex flex-wrap gap-2">
                        {members.map(m => (
                          <span key={m.id} className="px-2 py-1 bg-[#1A1A1A] border border-[#2A2A2A] rounded-md text-[11px] text-zinc-300">
                            {m.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: TIMELINE */}
        {activeTab === 'timeline' && (
          <div className="space-y-6">
            <Card className="bg-[#131313] border-[#2A2A2A] p-6 rounded-2xl space-y-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider text-[#c9ff00]">Add Timeline Entry</h3>
              <form onSubmit={handleAddTimelineItem} className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input 
                  type="text" 
                  placeholder="Title (e.g. Opening Remarks)" 
                  value={timelineForm.title}
                  onChange={(e) => setTimelineForm({ ...timelineForm, title: e.target.value })}
                  className="px-3 h-10 bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg text-xs text-white"
                />
                <select
                  value={timelineForm.type}
                  onChange={(e) => setTimelineForm({ ...timelineForm, type: e.target.value as TimelineItemType })}
                  className="px-3 h-10 bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg text-xs text-white"
                >
                  <option value="Opening Ceremony">Opening Ceremony</option>
                  <option value="Session">Session</option>
                  <option value="Workshop">Workshop</option>
                  <option value="Break">Break</option>
                  <option value="Networking">Networking</option>
                  <option value="Closing Ceremony">Closing Ceremony</option>
                </select>
                <input 
                  type="text" 
                  placeholder="Location" 
                  value={timelineForm.location}
                  onChange={(e) => setTimelineForm({ ...timelineForm, location: e.target.value })}
                  className="px-3 h-10 bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg text-xs text-white"
                />
                <input 
                  type="datetime-local" 
                  value={timelineForm.startTime}
                  onChange={(e) => setTimelineForm({ ...timelineForm, startTime: e.target.value })}
                  className="px-3 h-10 bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg text-xs text-white font-mono"
                />
                <input 
                  type="datetime-local" 
                  value={timelineForm.endTime}
                  onChange={(e) => setTimelineForm({ ...timelineForm, endTime: e.target.value })}
                  className="px-3 h-10 bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg text-xs text-white font-mono"
                />
                <Button type="submit" className="bg-[#c9ff00] text-black font-bold text-xs h-10 px-4 rounded-lg flex items-center justify-center gap-1.5">
                  <Plus size={14} /> Save Timeline Entry
                </Button>
              </form>
            </Card>

            <div className="space-y-3">
              {timelineItems.map((item) => (
                <div key={item.id} className="p-4 bg-[#131313] border border-[#2A2A2A] rounded-2xl flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white text-sm">{item.title}</span>
                      <Badge className="bg-[#c9ff00]/10 text-[#c9ff00] border-[#c9ff00]/30 text-[10px]">{item.type}</Badge>
                    </div>
                    <p className="text-xs text-zinc-400 mt-1">{item.location} • {new Date(item.startTime).toLocaleString()}</p>
                  </div>
                  <button onClick={() => db.deleteTimelineItem(item.id).then(loadTimeline)} className="text-red-400 p-2">
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 6: MISSIONS */}
        {activeTab === 'missions' && (
          <div className="space-y-6">
            <Card className="bg-[#131313] border-[#2A2A2A] p-6 rounded-2xl space-y-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider text-[#c9ff00]">Create Participant Mission</h3>
              <form onSubmit={handleCreateMission} className="space-y-3">
                <input 
                  type="text" 
                  placeholder="Mission Title (e.g. Post on X with #NOMAD2026)" 
                  value={newMission.title}
                  onChange={(e) => setNewMission({ ...newMission, title: e.target.value })}
                  className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-xs text-white"
                />
                <textarea 
                  placeholder="Instructions for participants..." 
                  value={newMission.description}
                  onChange={(e) => setNewMission({ ...newMission, description: e.target.value })}
                  className="w-full p-3 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-xs text-white"
                  rows={2}
                />
                <div className="flex items-center gap-3">
                  <input 
                    type="number" 
                    placeholder="Token Reward" 
                    value={newMission.tokenReward}
                    onChange={(e) => setNewMission({ ...newMission, tokenReward: parseInt(e.target.value) || 0 })}
                    className="px-4 h-10 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-xs text-white"
                  />
                  <Button type="submit" className="bg-[#c9ff00] text-black font-bold text-xs h-10 px-5 rounded-xl">
                    Publish Mission
                  </Button>
                </div>
              </form>
            </Card>

            <div className="space-y-3">
              {missions.map(m => (
                <div key={m.id} className="p-4 bg-[#131313] border border-[#2A2A2A] rounded-2xl flex items-center justify-between">
                  <div>
                    <span className="font-bold text-white text-sm">{m.title}</span>
                    <p className="text-xs text-zinc-400 mt-0.5">{m.description}</p>
                  </div>
                  <Badge className="bg-[#c9ff00]/10 text-[#c9ff00] border-[#c9ff00]/30 font-mono">+{m.tokenReward} Tokens</Badge>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 7: REWARDS */}
        {activeTab === 'rewards' && (
          <div className="space-y-6">
            <Card className="bg-[#131313] border-[#2A2A2A] p-6 rounded-2xl space-y-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider text-[#c9ff00]">Add Reward Item</h3>
              <form onSubmit={handleCreateReward} className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input 
                  type="text" 
                  placeholder="Reward Name (e.g. Limited Edition Hoodie)" 
                  value={newReward.name}
                  onChange={(e) => setNewReward({ ...newReward, name: e.target.value })}
                  className="px-3 h-10 bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg text-xs text-white"
                />
                <input 
                  type="number" 
                  placeholder="Token Cost" 
                  value={newReward.tokenCost}
                  onChange={(e) => setNewReward({ ...newReward, tokenCost: parseInt(e.target.value) || 0 })}
                  className="px-3 h-10 bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg text-xs text-white"
                />
                <input 
                  type="number" 
                  placeholder="Available Inventory" 
                  value={newReward.inventory}
                  onChange={(e) => setNewReward({ ...newReward, inventory: parseInt(e.target.value) || 0 })}
                  className="px-3 h-10 bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg text-xs text-white"
                />
                <Button type="submit" className="bg-[#c9ff00] text-black font-bold text-xs h-10 px-5 rounded-lg">
                  Add Reward to Inventory
                </Button>
              </form>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {rewards.map(r => (
                <Card key={r.id} className="bg-[#131313] border-[#2A2A2A] p-4 rounded-2xl space-y-2">
                  <span className="font-bold text-white text-sm block">{r.name}</span>
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-[#c9ff00]">{r.tokenCost} Tokens</span>
                    <span className="text-zinc-400">Stock: {r.inventory}</span>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* TAB 8: COORDINATORS */}
        {activeTab === 'coordinators' && (
          <div className="space-y-6">
            <Card className="bg-[#131313] border-[#2A2A2A] p-6 rounded-2xl space-y-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider text-[#c9ff00]">Invite Event Coordinator</h3>
              <form onSubmit={handleInviteCoordinator} className="flex gap-3">
                <input 
                  type="email" 
                  placeholder="User email address..." 
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  className="flex-1 px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-xs text-white"
                />
                <Button type="submit" className="bg-[#c9ff00] text-black font-bold text-xs h-11 px-6 rounded-xl shrink-0">
                  Send Invitation
                </Button>
              </form>
            </Card>

            <div className="space-y-3">
              {coordinators.map(({ coordinator, user: coordUser }) => (
                <div key={coordinator.id} className="p-4 bg-[#131313] border border-[#2A2A2A] rounded-2xl flex items-center justify-between">
                  <div>
                    <span className="font-bold text-white text-sm">{coordUser.name}</span>
                    <span className="text-xs text-zinc-400 block font-mono">{coordUser.email}</span>
                  </div>
                  <Badge className="bg-[#c9ff00]/10 text-[#c9ff00] border-[#c9ff00]/30">{coordinator.status}</Badge>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 9: ANNOUNCEMENTS */}
        {activeTab === 'announcements' && (
          <div className="space-y-6">
            <Card className="bg-[#131313] border-[#2A2A2A] p-6 rounded-2xl space-y-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider text-[#c9ff00]">Broadcast Broadcast Announcement</h3>
              <form onSubmit={handlePublishAnnouncement} className="space-y-3">
                <input 
                  type="text" 
                  placeholder="Announcement Title" 
                  value={announcementForm.title}
                  onChange={(e) => setAnnouncementForm({ ...announcementForm, title: e.target.value })}
                  className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-xs text-white"
                />
                <textarea 
                  placeholder="Message for participants..." 
                  value={announcementForm.description}
                  onChange={(e) => setAnnouncementForm({ ...announcementForm, description: e.target.value })}
                  className="w-full p-3 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-xs text-white"
                  rows={3}
                />
                <Button type="submit" className="bg-[#c9ff00] text-black font-bold text-xs h-10 px-6 rounded-xl">
                  Broadcast Now
                </Button>
              </form>
            </Card>

            <div className="space-y-3">
              {updates.map(u => (
                <div key={u.id} className="p-4 bg-[#131313] border border-[#2A2A2A] rounded-2xl space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white text-sm">{u.title}</span>
                    <span className="text-[10px] text-zinc-500 font-mono">{new Date(u.createdAt).toLocaleString()}</span>
                  </div>
                  <p className="text-xs text-zinc-400">{u.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 10: REFERRALS */}
        {activeTab === 'referrals' && (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-white">Referral Conversions Leaderboard</h3>
            <div className="space-y-2">
              {referrals.map((r, i) => (
                <div key={r.id} className="p-4 bg-[#131313] border border-[#2A2A2A] rounded-2xl flex items-center justify-between">
                  <div>
                    <span className="font-bold text-white text-sm">#{i+1} {r.user.name}</span>
                    <span className="text-xs text-zinc-400 block font-mono">Code: {r.referralCode}</span>
                  </div>
                  <span className="text-sm font-extrabold text-[#c9ff00] font-mono">{r.conversionsCount} Conversions</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 11: PAYMENTS */}
        {activeTab === 'payments' && (
          <Card className="bg-[#131313] border-[#2A2A2A] p-6 rounded-2xl space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <DollarSign className="text-[#c9ff00]" size={20} />
              Payment & Fee Structure
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
              <div className="p-4 bg-[#1A1A1A] rounded-xl">
                <span className="text-zinc-400 block mb-1">Fee Mode</span>
                <span className="text-white font-bold text-sm block">{event.feesConfig?.mode || 'Free'}</span>
              </div>
              <div className="p-4 bg-[#1A1A1A] rounded-xl">
                <span className="text-zinc-400 block mb-1">Currency</span>
                <span className="text-white font-bold text-sm block">{event.feesConfig?.currency || 'USD'}</span>
              </div>
            </div>
          </Card>
        )}

        {/* TAB 12: SETTINGS */}
        {activeTab === 'settings' && (
          <Card className="bg-[#131313] border-[#2A2A2A] p-6 rounded-2xl space-y-6">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Settings className="text-[#c9ff00]" size={20} />
              Event Settings & Details
            </h3>

            <form onSubmit={handleUpdateSettings} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-zinc-400 block mb-1">Event Name</label>
                  <input 
                    type="text" 
                    value={editName} 
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-4 h-10 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-xs"
                  />
                </div>

                <div>
                  <label className="text-xs text-zinc-400 block mb-1">Short Abbreviation</label>
                  <input 
                    type="text" 
                    value={editShortName} 
                    onChange={(e) => setEditShortName(e.target.value)}
                    className="w-full px-4 h-10 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-zinc-400 block mb-1">Description</label>
                <textarea 
                  value={editDescription} 
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full p-3 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-xs"
                  rows={4}
                />
              </div>

              <Button type="submit" disabled={isUpdatingDetails} className="bg-[#c9ff00] text-black font-bold text-xs h-10 px-6 rounded-xl">
                {isUpdatingDetails ? <Loader2 className="animate-spin" size={16} /> : 'Save Configuration'}
              </Button>
            </form>
          </Card>
        )}
      </div>
    </div>
  );
}
