import React, { useState, useEffect, FormEvent, ChangeEvent } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Event, EventRegistration, EventCoordinator, TimelineItem, EventUpdate, TimelineItemType, UpdateType, UserReferralInfo } from '@/src/types';
import { useAuth } from '@/src/lib/AuthContext';
import { db } from '@/src/lib/db';
import { Card, CardHeader, CardContent } from '@/src/components/ui/Card';
import { Button } from '@/src/components/ui/Button';
import { Badge } from '@/src/components/ui/Badge';
import { toast } from 'react-hot-toast';
import { 
  Settings, Users, Calendar, Megaphone, Share2, ShieldAlert, 
  Plus, Trash2, Check, X, Shield, Clock, MapPin, Sparkles, 
  UserPlus, ToggleLeft, ToggleRight, Loader2, Award, ArrowUpRight, ArrowLeft
} from 'lucide-react';

export function Manage() {
  const { eventId } = useParams<{ eventId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [event, setEvent] = useState<Event | null>(null);
  const [loadingEvent, setLoadingEvent] = useState(true);
  const [isCoordinator, setIsCoordinator] = useState(false);
  const [isCreator, setIsCreator] = useState(false);
  
  // Navigation Tabs
  const [activeTab, setActiveTab] = useState<'details' | 'registrations' | 'coordinators' | 'timeline' | 'updates' | 'referrals'>('details');

  // Loading States
  const [loadingRegs, setLoadingRegs] = useState(false);
  const [loadingCoords, setLoadingCoords] = useState(false);
  const [loadingTimeline, setLoadingTimeline] = useState(false);
  const [loadingUpdates, setLoadingUpdates] = useState(false);
  const [loadingReferrals, setLoadingReferrals] = useState(false);

  // Core Event Details State
  const [status, setStatus] = useState<'Draft' | 'Upcoming' | 'Live' | 'Ended' | 'Canceled'>('Draft');
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editImageUrl, setEditImageUrl] = useState('');
  const [editStartDate, setEditStartDate] = useState('');
  const [editEndDate, setEditEndDate] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editTags, setEditTags] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editLat, setEditLat] = useState('');
  const [editLng, setEditLng] = useState('');
  const [isUpdatingDetails, setIsUpdatingDetails] = useState(false);

  const handleCoverImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Cover image size must be less than 5MB");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditImageUrl(reader.result as string);
        toast.success("Cover image selected. Click 'Save Details' to apply.");
      };
      reader.readAsDataURL(file);
    }
  };

  const loadEvent = async () => {
    if (!eventId) return;
    try {
      const e = await db.getEvent(eventId);
      if (e) {
        setEvent(e);
        setIsCreator(e.creatorId === user?.id);
        setStatus(e.status);
        setEditName(e.name);
        setEditDescription(e.description);
        setEditImageUrl(e.imageUrl || '');
        setEditStartDate(e.startDate ? new Date(e.startDate).toISOString().slice(0, 16) : '');
        setEditEndDate(e.endDate ? new Date(e.endDate).toISOString().slice(0, 16) : '');
        setEditCategory(e.category || '');
        setEditTags(e.tags?.join(', ') || '');
        setEditLocation(e.locationAddress || '');
        setEditLat(e.lat?.toString() || '');
        setEditLng(e.lng?.toString() || '');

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

  const reloadEvent = () => {
    loadEvent();
  };

  useEffect(() => {
    let unsub: (() => void) | null = null;
    if (eventId && user) {
      loadEvent();
      unsub = db.subscribeToEvent(eventId, (updated) => {
        if (updated) {
          setEvent(updated);
          setStatus(updated.status);
          // Sync form fields if not currently updating
          setEditName(prev => prev || updated.name);
          setEditDescription(prev => prev || updated.description);
          setEditImageUrl(prev => prev || updated.imageUrl || '');
          setEditCategory(prev => prev || updated.category || '');
        }
      });
    }
    return () => {
      if (unsub) unsub();
    };
  }, [eventId, user]);

  // Registrations state
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [bannedUsers, setBannedUsers] = useState<any[]>([]);

  // Coordinators state
  const [coordinators, setCoordinators] = useState<any[]>([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [coordPerms, setCoordPerms] = useState({
    manageParticipants: true,
    manageMissions: true,
    manageRewards: true,
    manageTimeline: true,
    publishUpdates: true,
    checkInParticipants: true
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

  // General confirm dialog state
  const [confirmAction, setConfirmAction] = useState<{ type: 'status' | 'ban', payload: any, message: string } | null>(null);

  const allCategories = ['Technology', 'Music', 'Sports', 'Art', 'Food & Drink', 'Networking', 'Other'];

  const loadBaseData = async () => {
    if (!event) return;
    const b = await db.getBannedUsers(event.id);
    setBannedUsers(b);
  };

  // Fetch functions for tabs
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

  // Effect to load respective tab data
  useEffect(() => {
    if (!event) return;
    loadBaseData();
    if (activeTab === 'registrations') loadRegistrations();
    if (activeTab === 'coordinators') loadCoordinators();
    if (activeTab === 'timeline') loadTimeline();
    if (activeTab === 'updates') loadUpdates();
    if (activeTab === 'referrals') loadReferrals();
  }, [event?.id, activeTab]);

  // Actions: Details update
  const handleUpdateDetails = async (e: FormEvent) => {
    e.preventDefault();
    setIsUpdatingDetails(true);
    try {
      const tags = editTags.split(',').map(t => t.trim()).filter(t => t.length > 0);
      const lat = parseFloat(editLat);
      const lng = parseFloat(editLng);
      await db.updateEventDetails(event.id, user!.id, {
        name: editName,
        description: editDescription,
        imageUrl: editImageUrl || undefined,
        startDate: editStartDate ? new Date(editStartDate).toISOString() : event.startDate,
        endDate: editEndDate ? new Date(editEndDate).toISOString() : event.endDate,
        category: editCategory,
        tags,
        locationAddress: editLocation || undefined,
        lat: isNaN(lat) ? undefined : lat,
        lng: isNaN(lng) ? undefined : lng
      });
      toast.success("Event details updated live!");
      reloadEvent();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsUpdatingDetails(false);
    }
  };

  // Actions: Status update
  const requestStatusChange = (newStatus: 'Draft' | 'Upcoming' | 'Live' | 'Ended' | 'Canceled') => {
    if (status === 'Ended' || status === 'Canceled') {
      toast.error("Event has ended or is canceled. Status cannot be changed.");
      return;
    }
    setConfirmAction({
      type: 'status',
      payload: newStatus,
      message: `Are you sure you want to change the status to ${newStatus}? ${newStatus === 'Ended' || newStatus === 'Canceled' ? 'This action is irreversible.' : ''}`
    });
  };

  const executeStatusChange = async (newStatus: any) => {
    try {
      const updated = await db.setEventStatus(event.id, newStatus, user!.id);
      setStatus(updated.status);
      toast.success(`Event status updated to ${updated.status}.`);
      reloadEvent();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  // Actions: Registration approvals
  const handleApproveRegistration = async (regId: string) => {
    try {
      await db.updateRegistrationStatus(regId, 'Approved', user!.id);
      toast.success("Registration approved successfully!");
      loadRegistrations();
      reloadEvent();
    } catch (err: any) {
      toast.error(err.message || "Failed to approve.");
    }
  };

  const handleRejectRegistration = async (regId: string) => {
    try {
      await db.updateRegistrationStatus(regId, 'Rejected', user!.id);
      toast.success("Registration rejected.");
      loadRegistrations();
      reloadEvent();
    } catch (err: any) {
      toast.error(err.message || "Failed to reject.");
    }
  };

  // Actions: Coordinator Invites
  const handleInviteCoordinator = async (e: FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    try {
      await db.inviteCoordinator(event.id, inviteEmail.trim(), coordPerms, user!.id);
      toast.success(`Invitation sent to ${inviteEmail}!`);
      setInviteEmail('');
      loadCoordinators();
    } catch (err: any) {
      toast.error(err.message || "Invitation failed.");
    }
  };

  const handleTogglePermission = async (coordId: string, currentPerms: any, key: string) => {
    try {
      const updatedPerms = { ...currentPerms, [key]: !currentPerms[key] };
      await db.updateCoordinatorPermissions(event.id, coordId, updatedPerms);
      toast.success("Permissions updated");
      loadCoordinators();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleRemoveCoordinator = async (coordUserId: string) => {
    if (!window.confirm("Remove this coordinator?")) return;
    try {
      await db.removeCoordinator(event.id, coordUserId, user!.id);
      toast.success("Coordinator removed");
      loadCoordinators();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  // Actions: Timeline Management
  const handleAddTimelineItem = async (e: FormEvent) => {
    e.preventDefault();
    if (!timelineForm.title.trim() || !timelineForm.startTime || !timelineForm.endTime) {
      toast.error("Please complete all required fields");
      return;
    }
    try {
      await db.createTimelineItem(
        event.id,
        timelineForm.type,
        timelineForm.title.trim(),
        timelineForm.description.trim(),
        timelineForm.location.trim(),
        timelineForm.startTime,
        timelineForm.endTime,
        user!.id
      );
      toast.success("Timeline agenda item added!");
      setTimelineForm({
        title: '',
        description: '',
        type: 'Session',
        location: '',
        startTime: '',
        endTime: ''
      });
      loadTimeline();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleDeleteTimelineItem = async (itemId: string) => {
    if (!window.confirm("Delete this agenda slot?")) return;
    try {
      await db.deleteTimelineItem(itemId);
      toast.success("Agenda slot deleted");
      loadTimeline();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  // Actions: Update Publishing
  const handlePublishAnnouncement = async (e: FormEvent) => {
    e.preventDefault();
    if (!announcementForm.title.trim() || !announcementForm.description.trim()) {
      toast.error("Please fill in title and description");
      return;
    }
    try {
      await db.publishEventUpdate(
        event.id,
        announcementForm.title.trim(),
        announcementForm.description.trim(),
        announcementForm.type,
        user!.id
      );
      toast.success("Announcement published & participants notified!");
      setAnnouncementForm({ title: '', description: '', type: 'General' });
      loadUpdates();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleConfirm = () => {
    if (!confirmAction) return;
    if (confirmAction.type === 'status') executeStatusChange(confirmAction.payload);
    setConfirmAction(null);
  };

  // Count stats
  const approvedCount = registrations.filter(r => r.status === 'Approved').length;
  const pendingCount = registrations.filter(r => r.status === 'Pending').length;

  if (loadingEvent) {
    return (
      <div className="min-h-[400px] flex flex-col items-center justify-center text-zinc-400">
        <Loader2 className="animate-spin text-[#c9ff00] mb-4" size={32} />
        <span className="text-sm font-medium">Loading Operations Hub...</span>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="min-h-[400px] flex flex-col items-center justify-center text-zinc-400">
        <ShieldAlert className="text-red-500 mb-4" size={32} />
        <span className="text-sm font-medium">Event Not Found</span>
        <Button onClick={() => navigate('/')} className="mt-4 bg-[#c9ff00] text-black font-bold text-xs h-9 px-4 rounded-xl">
          Back to Home
        </Button>
      </div>
    );
  }

  if (!isCreator && !isCoordinator) {
    return (
      <div className="min-h-[400px] flex flex-col items-center justify-center text-zinc-400 p-6 text-center">
        <ShieldAlert className="text-red-500 mb-4" size={32} />
        <span className="text-sm font-medium block max-w-md">Access Denied. You do not have organizer or coordinator permissions for this event.</span>
        <Button onClick={() => navigate(`/events/${eventId}`)} className="mt-4 bg-[#c9ff00] text-black font-bold text-xs h-9 px-4 rounded-xl">
          Back to Event
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8 text-left">
      {confirmAction && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="bg-[#131313] border border-[#2A2A2A] rounded-2xl shadow-2xl max-w-md w-full p-6 animate-in fade-in zoom-in duration-200">
            <h3 className="text-xl font-bold text-white mb-2">Confirm Action</h3>
            <p className="text-zinc-400 mb-6 text-sm leading-relaxed">{confirmAction.message}</p>
            <div className="flex justify-end space-x-3">
              <Button variant="outline" onClick={() => setConfirmAction(null)}>Cancel</Button>
              <Button onClick={handleConfirm} className={confirmAction.type === 'status' && (confirmAction.payload === 'Ended' || confirmAction.payload === 'Canceled') ? 'bg-red-950/45 text-red-500 border border-red-500/30 hover:bg-red-900/30' : ''}>
                Confirm
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Navigation & Header */}
      <div className="flex flex-col gap-5">
        <div>
          <Link 
            to={`/events/${event.id}`} 
            className="inline-flex items-center gap-2 text-zinc-400 hover:text-white transition-all text-xs font-semibold bg-[#1A1A1A]/80 border border-[#2A2A2A] hover:border-zinc-700 px-3.5 py-2.5 rounded-xl shadow-sm"
          >
            <ArrowLeft size={14} />
            <span>Back to Event Dashboard</span>
          </Link>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#2A2A2A]/40 pb-5">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl md:text-3xl font-sans font-bold text-white tracking-tight">Event Operations Hub</h1>
              <Badge variant="secondary" className="bg-[#c9ff00]/10 text-[#c9ff00] border-[#c9ff00]/20 font-mono text-[10px] uppercase font-bold tracking-wider">{event.name}</Badge>
            </div>
            <p className="text-zinc-400 text-xs md:text-sm mt-1">Deploy schedules, approve participants, configure permissions, and broadcast announcements.</p>
          </div>
        </div>
      </div>

      {/* Responsive wrap-around Menu for Tabs */}
      <div className="flex flex-wrap border-b border-[#2A2A2A] gap-1 select-none">
        {[
          { id: 'details', label: 'Details', icon: Settings },
          { id: 'registrations', label: `Registrations (${pendingCount})`, icon: Users },
          { id: 'coordinators', label: 'Coordinators', icon: Shield },
          { id: 'timeline', label: 'Timeline Planner', icon: Calendar },
          { id: 'updates', label: 'Announcements', icon: Megaphone },
          { id: 'referrals', label: 'Referrals & Affiliates', icon: Share2 },
        ].map(tab => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-3 border-b-2 font-bold text-xs md:text-sm tracking-wide transition-all whitespace-nowrap cursor-pointer ${
                active 
                  ? 'border-[#c9ff00] text-white bg-[#c9ff00]/5' 
                  : 'border-transparent text-zinc-500 hover:text-zinc-300 hover:border-zinc-800'
              }`}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: DETAILS */}
      {activeTab === 'details' && (
        <div className="space-y-8 animate-in fade-in duration-200">
          <section className="space-y-4">
            <h2 className="text-xs font-bold font-sans uppercase tracking-wider text-zinc-400">Event status workflow</h2>
            <Card className="bg-[#131313] border border-[#2A2A2A] rounded-2xl">
              <CardContent className="pt-6 flex flex-wrap gap-3 items-center">
                <Button variant={status === 'Draft' ? 'primary' : 'outline'} onClick={() => requestStatusChange('Draft')} disabled={status === 'Ended' || status === 'Canceled'}>Draft</Button>
                <Button variant={status === 'Upcoming' ? 'primary' : 'outline'} onClick={() => requestStatusChange('Upcoming')} disabled={status === 'Ended' || status === 'Canceled'}>Upcoming</Button>
                <Button variant={status === 'Live' ? 'primary' : 'outline'} className={status === 'Live' ? 'bg-emerald-955/30 text-emerald-400 border border-emerald-500/20' : ''} onClick={() => requestStatusChange('Live')} disabled={status === 'Ended' || status === 'Canceled'}>Live</Button>
                <Button variant={status === 'Ended' ? 'primary' : 'outline'} onClick={() => requestStatusChange('Ended')} disabled={status === 'Ended' || status === 'Canceled'}>End Event</Button>
                <Button variant={status === 'Canceled' ? 'primary' : 'outline'} onClick={() => requestStatusChange('Canceled')} className="text-red-500 border-red-500/20 hover:bg-red-500/10" disabled={status === 'Canceled' || status === 'Ended'}>Cancel Event</Button>
                <div className="ml-auto text-xs text-zinc-400">
                  Status: <strong className="text-white bg-[#1A1A1A] border border-[#2A2A2A] px-2.5 py-1.5 rounded-lg ml-1 font-mono">{status?.toUpperCase()}</strong>
                </div>
              </CardContent>
            </Card>
          </section>

          <section className="space-y-4">
            <h2 className="text-xs font-bold font-sans uppercase tracking-wider text-zinc-400">Core parameters</h2>
            <Card className="bg-[#131313] border border-[#2A2A2A] rounded-2xl">
              <CardContent className="pt-6">
                <form onSubmit={handleUpdateDetails} className="space-y-5">
                  {/* Cover Image Header Preview & Upload */}
                  <div className="space-y-2">
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Event Cover Image</label>
                    <div className="flex flex-col sm:flex-row items-center gap-4">
                      <div className="w-full sm:w-48 h-28 rounded-xl overflow-hidden border border-[#2A2A2A] bg-zinc-900 relative shrink-0">
                        {editImageUrl ? (
                          <img src={editImageUrl} alt="Cover Preview" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-zinc-600 text-xs font-mono">
                            No Cover Image
                          </div>
                        )}
                      </div>
                      <div className="flex-1 space-y-2 w-full">
                        <input 
                          type="text" 
                          value={editImageUrl}
                          onChange={(e) => setEditImageUrl(e.target.value)}
                          placeholder="Paste image URL (https://...)"
                          className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] text-white text-xs font-mono"
                        />
                        <div className="flex items-center gap-2">
                          <label className="cursor-pointer bg-[#1A1A1A] hover:bg-[#252525] border border-[#2A2A2A] text-zinc-300 text-xs font-medium px-3 h-8 rounded-lg flex items-center justify-center transition-colors">
                            Upload File
                            <input 
                              type="file" 
                              accept="image/*" 
                              onChange={handleCoverImageUpload} 
                              className="hidden" 
                            />
                          </label>
                          <span className="text-[11px] text-zinc-500">Supports PNG, JPG, WebP up to 5MB</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Event Name</label>
                    <input 
                      type="text" 
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] text-white text-sm"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Start Date & Time</label>
                      <input 
                        type="datetime-local" 
                        value={editStartDate}
                        onChange={(e) => setEditStartDate(e.target.value)}
                        className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] text-white text-xs font-mono"
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">End Date & Time</label>
                      <input 
                        type="datetime-local" 
                        value={editEndDate}
                        onChange={(e) => setEditEndDate(e.target.value)}
                        className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] text-white text-xs font-mono"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Description</label>
                    <textarea 
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      className="w-full px-4 py-3 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] text-white text-sm min-h-[100px]"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Category</label>
                      <select 
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value)}
                        className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] text-white text-sm cursor-pointer"
                      >
                        <option value="" className="bg-[#131313]">No Category</option>
                        {allCategories.map(c => <option key={c} value={c} className="bg-[#131313]">{c}</option>)}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Tags (Comma Separated)</label>
                      <input 
                        type="text" 
                        value={editTags}
                        onChange={(e) => setEditTags(e.target.value)}
                        placeholder="e.g. startup, tech, networking"
                        className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] text-white text-sm"
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Location Address</label>
                    <input 
                      type="text" 
                      value={editLocation}
                      onChange={(e) => setEditLocation(e.target.value)}
                      placeholder="e.g. 123 Main St"
                      className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] text-white text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Latitude</label>
                      <input 
                        type="number" 
                        step="any"
                        value={editLat}
                        onChange={(e) => setEditLat(e.target.value)}
                        className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] text-white text-sm"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Longitude</label>
                      <input 
                        type="number" 
                        step="any"
                        value={editLng}
                        onChange={(e) => setEditLng(e.target.value)}
                        className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] text-white text-sm"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end pt-2">
                    <Button type="submit" disabled={isUpdatingDetails} className="h-10 px-5 rounded-lg bg-[#c9ff00] text-black hover:bg-[#b1e500]">
                      {isUpdatingDetails ? 'Saving...' : 'Save Details'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </section>
        </div>
      )}

      {/* TAB 2: REGISTRATIONS & APPROVALS */}
      {activeTab === 'registrations' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          
          {/* Capacity Progress Overview */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-xl p-4">
              <span className="text-[10px] font-bold text-zinc-500 uppercase block tracking-wider">Seats Confirmed</span>
              <span className="text-2xl font-bold font-mono text-white mt-1 block">{approvedCount} {event.maxSeats ? `/ ${event.maxSeats}` : ''}</span>
            </div>
            <div className="bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-xl p-4">
              <span className="text-[10px] font-bold text-zinc-500 uppercase block tracking-wider">Awaiting Review</span>
              <span className="text-2xl font-bold font-mono text-amber-400 mt-1 block">{pendingCount}</span>
            </div>
            <div className="bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-xl p-4">
              <span className="text-[10px] font-bold text-zinc-500 uppercase block tracking-wider">Banned List</span>
              <span className="text-2xl font-bold font-mono text-red-400 mt-1 block">{bannedUsers.length}</span>
            </div>
          </div>

          {/* Pending Applications Queue */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold font-sans uppercase tracking-wider text-zinc-400">Pending Registrations</h3>
            {loadingRegs ? (
              <div className="p-8 flex justify-center text-zinc-500"><Loader2 className="animate-spin" /></div>
            ) : registrations.filter(r => r.status === 'Pending').length === 0 ? (
              <div className="p-10 border border-dashed border-[#2A2A2A] rounded-xl text-center text-zinc-600 text-xs">No pending applications to review.</div>
            ) : (
              <div className="border border-[#2A2A2A] rounded-2xl bg-[#131313] divide-y divide-[#2A2A2A] overflow-hidden">
                {registrations.filter(r => r.status === 'Pending').map((reg: any) => (
                  <div key={reg.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <img src={reg.user?.avatarUrl} alt={reg.user?.name} className="w-10 h-10 rounded-full border border-[#2A2A2A] object-cover bg-zinc-900" />
                      <div>
                        <div className="font-bold text-sm text-white">{reg.user?.name}</div>
                        <div className="text-xs text-zinc-500">{reg.user?.email}</div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[9px] font-bold bg-[#1A1A1A] text-zinc-400 border border-[#2A2A2A] px-1.5 py-0.5 rounded uppercase">{reg.registrationType}</span>
                          <span className="text-[9px] font-bold bg-[#1A1A1A] text-zinc-400 border border-[#2A2A2A] px-1.5 py-0.5 rounded uppercase">{reg.paymentStatus}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button 
                        size="sm" 
                        onClick={() => handleRejectRegistration(reg.id)}
                        className="bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 text-xs px-3 h-8 rounded-lg"
                      >
                        Reject
                      </Button>
                      <Button 
                        size="sm" 
                        onClick={() => handleApproveRegistration(reg.id)}
                        className="bg-[#c9ff00] hover:bg-[#b1e500] text-black text-xs font-bold px-3.5 h-8 rounded-lg"
                      >
                        Approve
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Active / Approved Participants */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold font-sans uppercase tracking-wider text-zinc-400">Approved Participants ({approvedCount})</h3>
            {loadingRegs ? (
              <div className="p-8 flex justify-center text-zinc-500"><Loader2 className="animate-spin" /></div>
            ) : registrations.filter(r => r.status === 'Approved').length === 0 ? (
              <div className="p-10 border border-dashed border-[#2A2A2A] rounded-xl text-center text-zinc-600 text-xs">No approved participants yet.</div>
            ) : (
              <div className="border border-[#2A2A2A] rounded-2xl bg-[#131313] divide-y divide-[#2A2A2A] overflow-hidden">
                {registrations.filter(r => r.status === 'Approved').map((reg: any) => (
                  <div key={reg.id} className="p-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <img src={reg.user?.avatarUrl} alt={reg.user?.name} className="w-9 h-9 rounded-full border border-[#2A2A2A] object-cover bg-zinc-900" />
                      <div>
                        <div className="font-semibold text-sm text-white">{reg.user?.name}</div>
                        <div className="text-xs text-zinc-500">{reg.user?.email}</div>
                      </div>
                    </div>
                    <Badge variant="success">APPROVED</Badge>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Banned Users */}
          {bannedUsers.length > 0 && (
            <div className="space-y-3 pt-4 border-t border-[#2A2A2A]">
              <h3 className="text-sm font-bold font-sans uppercase tracking-wider text-red-500">Banned Participant Log</h3>
              <div className="border border-red-950/20 bg-red-950/5 rounded-2xl divide-y divide-red-950/15 overflow-hidden">
                {bannedUsers.map(b => (
                  <div key={b.id} className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <img src={b.user?.avatarUrl} alt={b.user?.name} className="w-9 h-9 rounded-full border border-red-900/30 object-cover bg-zinc-900 opacity-50 grayscale" />
                      <div>
                        <div className="font-semibold text-zinc-400 line-through text-sm">{b.user?.name}</div>
                        <div className="text-xs text-red-400 mt-0.5">Reason: {b.reason}</div>
                      </div>
                    </div>
                    <Badge className="bg-red-950/30 text-red-400 border border-red-500/20 font-mono text-[9px]">BANNED</Badge>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      )}

      {/* TAB 3: COORDINATORS SECTION */}
      {activeTab === 'coordinators' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          
          {/* Invite Coordinator Form */}
          <Card className="bg-[#131313] border border-[#2A2A2A] rounded-2xl">
            <CardHeader className="border-b border-[#2A2A2A] p-5">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Invite Event Coordinator</h3>
              <p className="text-[11px] text-zinc-500">Coordinators help managing attendees, editing timelines, and sending updates.</p>
            </CardHeader>
            <CardContent className="p-6">
              <form onSubmit={handleInviteCoordinator} className="space-y-5">
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider">User Email Address</label>
                  <div className="flex gap-2">
                    <input 
                      type="email" 
                      required
                      placeholder="e.g. coordinator@nomad.com"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      className="flex-1 px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] text-white text-sm"
                    />
                    <Button type="submit" className="h-11 px-5 rounded-xl bg-[#c9ff00] text-black font-bold text-xs flex items-center gap-1.5 shrink-0">
                      <UserPlus size={14} />
                      <span>Invite</span>
                    </Button>
                  </div>
                </div>

                {/* Permissions checkboxes */}
                <div className="space-y-2.5 pt-3 border-t border-[#2A2A2A]/50">
                  <span className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1">Assigned Permissions</span>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    {[
                      { key: 'manageParticipants', label: 'Approve & manage attendees' },
                      { key: 'manageMissions', label: 'Manage quests & missions' },
                      { key: 'manageRewards', label: 'Handle store & rewards' },
                      { key: 'manageTimeline', label: 'Edit schedule agenda' },
                      { key: 'publishUpdates', label: 'Broadcast critical news' },
                      { key: 'checkInParticipants', label: 'Check in delegates live' }
                    ].map(p => (
                      <label key={p.key} className="flex items-center gap-2.5 bg-[#1A1A1A]/40 border border-[#2A2A2A]/40 p-3 rounded-lg cursor-pointer hover:border-[#c9ff00]/20 select-none">
                        <input 
                          type="checkbox" 
                          checked={(coordPerms as any)[p.key]}
                          onChange={(e) => setCoordPerms({ ...coordPerms, [p.key]: e.target.checked })}
                          className="accent-[#c9ff00]"
                        />
                        <span className="text-zinc-300">{p.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Active & Pending Coordinators List */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold font-sans uppercase tracking-wider text-zinc-400">Current Coordinators Team</h3>
            {loadingCoords ? (
              <div className="p-8 flex justify-center text-zinc-500"><Loader2 className="animate-spin" /></div>
            ) : coordinators.length === 0 ? (
              <div className="p-10 border border-dashed border-[#2A2A2A] rounded-xl text-center text-zinc-600 text-xs">You have not invited any coordinators yet.</div>
            ) : (
              <div className="space-y-4">
                {coordinators.map(({ coordinator, user: coordUser }: any) => (
                  <Card key={coordinator.id} className="bg-[#131313] border border-[#2A2A2A] rounded-xl">
                    <CardContent className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-5">
                      <div className="flex items-center gap-3">
                        <img src={coordUser?.avatarUrl} alt={coordUser?.name} className="w-10 h-10 rounded-full border border-[#2A2A2A] object-cover bg-zinc-900" />
                        <div>
                          <div className="font-bold text-sm text-white flex items-center gap-2">
                            <span>{coordUser?.name || coordinator.userId}</span>
                            <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold ${
                              coordinator.status === 'Accepted' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                            }`}>
                              {coordinator.status.toUpperCase()}
                            </span>
                          </div>
                          <div className="text-xs text-zinc-500 mt-0.5">{coordUser?.email}</div>
                        </div>
                      </div>

                      {/* Permissions granular controls */}
                      <div className="flex flex-col md:flex-row md:items-center gap-4">
                        <div className="flex flex-wrap gap-1.5">
                          {Object.keys(coordinator.permissions).map((permKey: string) => {
                            const isGranted = coordinator.permissions[permKey];
                            return (
                              <button
                                key={permKey}
                                onClick={() => handleTogglePermission(coordinator.id, coordinator.permissions, permKey)}
                                className={`text-[10px] font-mono font-bold px-2 py-1 rounded transition-colors border ${
                                  isGranted 
                                    ? 'bg-[#c9ff00]/10 text-[#c9ff00] border-[#c9ff00]/20' 
                                    : 'bg-[#1A1A1A] text-zinc-600 border-zinc-800'
                                }`}
                              >
                                {permKey.replace('manage', '').replace('checkIn', '')}
                              </button>
                            );
                          })}
                        </div>
                        <Button 
                          variant="danger" 
                          size="icon" 
                          onClick={() => handleRemoveCoordinator(coordinator.id)}
                          className="h-8 w-8 rounded-lg text-red-400 hover:bg-red-500/10 shrink-0 self-end md:self-auto"
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>

        </div>
      )}

      {/* TAB 4: TIMELINE PLANNER */}
      {activeTab === 'timeline' && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 animate-in fade-in duration-200">
          
          {/* Add Agenda Item Form */}
          <div className="lg:col-span-2">
            <Card className="bg-[#131313] border border-[#2A2A2A] rounded-2xl sticky top-6">
              <CardHeader className="border-b border-[#2A2A2A] p-5">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Add Agenda Slot</h3>
                <p className="text-[11px] text-zinc-500">Insert schedules, workshops, sessions, or key networking breaks.</p>
              </CardHeader>
              <CardContent className="p-6">
                <form onSubmit={handleAddTimelineItem} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Session Title</label>
                    <input 
                      type="text" 
                      required
                      placeholder="e.g. Keynote Address"
                      value={timelineForm.title}
                      onChange={(e) => setTimelineForm({ ...timelineForm, title: e.target.value })}
                      className="w-full px-3.5 h-10 bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg focus:outline-none focus:border-[#c9ff00] text-white text-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Slot Type</label>
                    <select 
                      value={timelineForm.type}
                      onChange={(e) => setTimelineForm({ ...timelineForm, type: e.target.value as any })}
                      className="w-full px-3 h-10 bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg focus:outline-none focus:border-[#c9ff00] text-white text-xs cursor-pointer"
                    >
                      {['Opening Ceremony', 'Session', 'Workshop', 'Break', 'Networking', 'Closing Ceremony'].map(t => (
                        <option key={t} value={t} className="bg-[#131313]">{t}</option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Start Time</label>
                      <input 
                        type="datetime-local" 
                        required
                        value={timelineForm.startTime}
                        onChange={(e) => setTimelineForm({ ...timelineForm, startTime: e.target.value })}
                        className="w-full px-2.5 h-10 bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg focus:outline-none focus:border-[#c9ff00] text-white text-[11px]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider">End Time</label>
                      <input 
                        type="datetime-local" 
                        required
                        value={timelineForm.endTime}
                        onChange={(e) => setTimelineForm({ ...timelineForm, endTime: e.target.value })}
                        className="w-full px-2.5 h-10 bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg focus:outline-none focus:border-[#c9ff00] text-white text-[11px]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Room / Location</label>
                    <input 
                      type="text" 
                      placeholder="e.g. Main Auditorium"
                      value={timelineForm.location}
                      onChange={(e) => setTimelineForm({ ...timelineForm, location: e.target.value })}
                      className="w-full px-3.5 h-10 bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg focus:outline-none focus:border-[#c9ff00] text-white text-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Description</label>
                    <textarea 
                      placeholder="Enter details, speaker info, etc."
                      value={timelineForm.description}
                      onChange={(e) => setTimelineForm({ ...timelineForm, description: e.target.value })}
                      className="w-full px-3 py-2.5 bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg focus:outline-none focus:border-[#c9ff00] text-white text-xs min-h-[60px]"
                    />
                  </div>

                  <div className="flex justify-start">
                    <Button type="submit" className="h-10 rounded-lg bg-[#c9ff00] text-black font-bold text-xs flex items-center justify-center gap-1">
                      <Plus size={14} />
                      <span>Add to Timeline</span>
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Agenda items list */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="text-sm font-bold font-sans uppercase tracking-wider text-zinc-400">Chronological Event Timeline</h3>
            {loadingTimeline ? (
              <div className="p-8 flex justify-center text-zinc-500"><Loader2 className="animate-spin" /></div>
            ) : timelineItems.length === 0 ? (
              <div className="p-10 border border-dashed border-[#2A2A2A] rounded-xl text-center text-zinc-600 text-xs">Timeline is currently empty. Define schedule slots.</div>
            ) : (
              <div className="relative border-l-2 border-[#2A2A2A] pl-5 ml-2.5 space-y-6">
                {timelineItems.map((item) => (
                  <div key={item.id} className="relative group text-left">
                    {/* Circle Node indicator */}
                    <div className="absolute -left-[27px] top-1 w-3 h-3 rounded-full bg-[#c9ff00] border-4 border-black group-hover:scale-125 transition-transform"></div>
                    
                    <div className="flex justify-between items-start gap-4">
                      <div className="space-y-1">
                        <span className="text-[10px] font-mono text-[#c9ff00] font-bold uppercase">{item.type}</span>
                        <h4 className="text-sm font-bold text-white leading-snug">{item.title}</h4>
                        <p className="text-[11px] text-zinc-400">{item.description}</p>
                        
                        <div className="flex flex-wrap items-center gap-3 text-[10px] text-zinc-500 mt-2">
                          <span className="flex items-center gap-1">
                            <Clock size={11} />
                            <span>{new Date(item.startTime).toLocaleString([], {hour: '2-digit', minute:'2-digit', month: 'short', day: 'numeric'})} - {new Date(item.endTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                          </span>
                          {item.location && (
                            <span className="flex items-center gap-1">
                              <MapPin size={11} />
                              <span>{item.location}</span>
                            </span>
                          )}
                        </div>
                      </div>
                      <Button 
                        variant="danger" 
                        size="icon" 
                        onClick={() => handleDeleteTimelineItem(item.id)}
                        className="h-7 w-7 rounded-md text-red-400 opacity-0 group-hover:opacity-100 hover:bg-red-500/10 transition-all shrink-0"
                      >
                        <Trash2 size={12} />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      )}

      {/* TAB 5: ANNOUNCEMENTS */}
      {activeTab === 'updates' && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 animate-in fade-in duration-200">
          
          {/* Dispatch Announcement Form */}
          <div className="lg:col-span-2">
            <Card className="bg-[#131313] border border-[#2A2A2A] rounded-2xl sticky top-6">
              <CardHeader className="border-b border-[#2A2A2A] p-5">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Broadcast Update</h3>
                <p className="text-[11px] text-zinc-500">Publish urgent change alerts or announcements. Registered participants receive instant automated alerts.</p>
              </CardHeader>
              <CardContent className="p-6">
                <form onSubmit={handlePublishAnnouncement} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Announcement Title</label>
                    <input 
                      type="text" 
                      required
                      placeholder="e.g. Schedule delay or venue shifts..."
                      value={announcementForm.title}
                      onChange={(e) => setAnnouncementForm({ ...announcementForm, title: e.target.value })}
                      className="w-full px-3.5 h-10 bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg focus:outline-none focus:border-[#c9ff00] text-white text-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Classification</label>
                    <select 
                      value={announcementForm.type}
                      onChange={(e) => setAnnouncementForm({ ...announcementForm, type: e.target.value as any })}
                      className="w-full px-3 h-10 bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg focus:outline-none focus:border-[#c9ff00] text-white text-xs cursor-pointer"
                    >
                      {['General', 'Schedule Change', 'Emergency', 'Mission Update', 'Reward Update', 'Venue Update'].map(t => (
                        <option key={t} value={t} className="bg-[#131313]">{t}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Message Content</label>
                    <textarea 
                      required
                      placeholder="Write your news update here..."
                      value={announcementForm.description}
                      onChange={(e) => setAnnouncementForm({ ...announcementForm, description: e.target.value })}
                      className="w-full px-3 py-2.5 bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg focus:outline-none focus:border-[#c9ff00] text-white text-xs min-h-[100px]"
                    />
                  </div>

                  <div className="flex justify-start">
                    <Button type="submit" className="h-10 rounded-lg bg-[#c9ff00] text-black font-bold text-xs flex items-center justify-center gap-1">
                      <Megaphone size={14} />
                      <span>Publish & Notify</span>
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Past Announcements Feed */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="text-sm font-bold font-sans uppercase tracking-wider text-zinc-400">Broadcast Feed History</h3>
            {loadingUpdates ? (
              <div className="p-8 flex justify-center text-zinc-500"><Loader2 className="animate-spin" /></div>
            ) : updates.length === 0 ? (
              <div className="p-10 border border-dashed border-[#2A2A2A] rounded-xl text-center text-zinc-600 text-xs">No updates have been broadcasted yet.</div>
            ) : (
              <div className="space-y-3.5">
                {updates.map((up) => (
                  <Card key={up.id} className="bg-[#131313] border border-[#2A2A2A] rounded-xl text-left">
                    <CardContent className="p-4 space-y-2">
                      <div className="flex justify-between items-center">
                        <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded border ${
                          up.type === 'Emergency' ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-[#c9ff00]/10 text-[#c9ff00] border-[#c9ff00]/20'
                        }`}>
                          {up.type?.toUpperCase()}
                        </span>
                        <span className="text-[10px] text-zinc-500">{new Date(up.createdAt).toLocaleDateString([], {month: 'short', day:'numeric', hour:'2-digit', minute:'2-digit'})}</span>
                      </div>
                      <h4 className="text-xs font-bold text-white">{up.title}</h4>
                      <p className="text-xs text-zinc-300 leading-relaxed">{up.description}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>

        </div>
      )}

      {/* TAB 6: REFERRALS */}
      {activeTab === 'referrals' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          
          {/* Summary stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-xl p-4">
              <span className="text-[10px] font-bold text-zinc-500 uppercase block tracking-wider">Total Referral Codes</span>
              <span className="text-2xl font-bold font-mono text-white mt-1 block">{referrals.length}</span>
            </div>
            <div className="bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-xl p-4">
              <span className="text-[10px] font-bold text-zinc-500 uppercase block tracking-wider">Link Visits</span>
              <span className="text-2xl font-bold font-mono text-[#c9ff00] mt-1 block">
                {referrals.reduce((sum, r) => sum + (r.visitsCount || 0), 0)}
              </span>
            </div>
            <div className="bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-xl p-4">
              <span className="text-[10px] font-bold text-zinc-500 uppercase block tracking-wider">referred conversions</span>
              <span className="text-2xl font-bold font-mono text-emerald-400 mt-1 block">
                {referrals.reduce((sum, r) => sum + (r.conversionsCount || 0), 0)}
              </span>
            </div>
            <div className="bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-xl p-4">
              <span className="text-[10px] font-bold text-zinc-500 uppercase block tracking-wider">conversion rate</span>
              <span className="text-2xl font-bold font-mono text-white mt-1 block">
                {(() => {
                  const visits = referrals.reduce((sum, r) => sum + (r.visitsCount || 0), 0);
                  const convs = referrals.reduce((sum, r) => sum + (r.conversionsCount || 0), 0);
                  return visits > 0 ? `${((convs / visits) * 100).toFixed(1)}%` : '0%';
                })()}
              </span>
            </div>
          </div>

          {/* Leaderboard Table of Affiliates */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold font-sans uppercase tracking-wider text-zinc-400">Nomad Ambassador Leaderboard</h3>
            {loadingReferrals ? (
              <div className="p-8 flex justify-center text-zinc-500"><Loader2 className="animate-spin" /></div>
            ) : referrals.length === 0 ? (
              <div className="p-10 border border-dashed border-[#2A2A2A] rounded-xl text-center text-zinc-600 text-xs">No referral codes active yet. Affiliates can create codes in their dashboards.</div>
            ) : (
              <Card className="bg-[#131313] border border-[#2A2A2A] rounded-2xl overflow-hidden text-left">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-[#2A2A2A] bg-[#1A1A1A]/30 text-zinc-500 font-bold uppercase tracking-wider text-left">
                        <th className="p-4">Rank</th>
                        <th className="p-4">Ambassador</th>
                        <th className="p-4">Affiliate Code</th>
                        <th className="p-4 text-center">Visits</th>
                        <th className="p-4 text-center">Conversions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#2A2A2A]">
                      {[...referrals]
                        .sort((a, b) => (b.conversionsCount || 0) - (a.conversionsCount || 0))
                        .map((ref, idx) => (
                          <tr key={ref.id} className="hover:bg-[#1A1A1A]/20 transition-colors">
                            <td className="p-4 font-mono font-bold text-zinc-500">
                              {idx === 0 ? '🏆 1st' : idx === 1 ? '🥈 2nd' : idx === 2 ? '🥉 3rd' : `${idx + 1}th`}
                            </td>
                            <td className="p-4">
                              <div className="flex items-center gap-2.5">
                                <img src={ref.user?.avatarUrl} alt={ref.user?.name} className="w-7 h-7 rounded-full border border-[#2A2A2A] object-cover bg-zinc-900" />
                                <span className="font-semibold text-white">{ref.user?.name || 'Ambassador'}</span>
                              </div>
                            </td>
                            <td className="p-4 font-mono font-bold text-[#c9ff00] uppercase">{ref.referralCode}</td>
                            <td className="p-4 text-center font-mono text-zinc-400">{ref.visitsCount || 0}</td>
                            <td className="p-4 text-center font-mono font-bold text-emerald-400">{ref.conversionsCount || 0}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}
          </div>

        </div>
      )}

    </div>
  );
}
