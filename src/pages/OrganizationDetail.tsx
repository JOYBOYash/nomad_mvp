import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';
import { db } from '../lib/db';
import { Organization, User, Event } from '../types';
import { Card, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { 
  ArrowLeft, Users, Calendar, Settings, Compass, Link as LinkIcon, 
  Mail, MapPin, Twitter, Linkedin, Heart, Shield, LogOut, 
  Trash2, UserPlus, Send, RefreshCw, Check, X, ShieldAlert 
} from 'lucide-react';
import { toast } from 'react-hot-toast';

export function OrganizationDetail() {
  const { orgId } = useParams<{ orgId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [org, setOrg] = useState<Organization | null>(null);
  const [members, setMembers] = useState<{ user: User; role: string; joinedAt: string }[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [invitations, setInvitations] = useState<any[]>([]);
  
  const [activeTab, setActiveTab] = useState<'overview' | 'members' | 'events' | 'settings'>('overview');

  // Inputs for owner actions
  const [inviteEmail, setInviteEmail] = useState('');
  const [transferOwnerId, setTransferOwnerId] = useState('');

  // Settings form
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [email, setEmail] = useState('');
  const [location, setLocation] = useState('');
  const [socialTwitter, setSocialTwitter] = useState('');
  const [socialLinkedin, setSocialLinkedin] = useState('');

  const loadData = async () => {
    if (!orgId) return;
    setLoading(true);
    try {
      const o = await db.getOrganization(orgId);
      if (!o) {
        toast.error("Organization not found.");
        navigate('/');
        return;
      }
      setOrg(o);
      
      // Initialize settings form values
      setName(o.name);
      setDescription(o.description);
      setWebsiteUrl(o.websiteUrl || '');
      setEmail(o.email || '');
      setLocation(o.location || '');
      setSocialTwitter(o.socialTwitter || '');
      setSocialLinkedin(o.socialLinkedin || '');

      // Load members & events
      const [m, e] = await Promise.all([
        db.getOrganizationMembers(orgId),
        db.getOrganizationEvents(orgId)
      ]);
      setMembers(m);
      setEvents(e);
    } catch (err: any) {
      toast.error("Error loading organization data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [orgId]);

  if (loading || !org) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <LoaderComponent />
      </div>
    );
  }

  const isOwner = org.ownerId === user?.id;
  const isMember = org.members?.includes(user?.id || '') || false;
  const isFollowing = org.followers?.includes(user?.id || '') || false;

  const handleFollowToggle = async () => {
    if (!user) return;
    try {
      if (isFollowing) {
        await db.unfollowOrganization(org.id, user.id);
        toast.success(`Unfollowed ${org.name}`);
      } else {
        await db.followOrganization(org.id, user.id);
        toast.success(`Following ${org.name}!`);
      }
      loadData();
    } catch (err) {
      toast.error("Failed to update follow status.");
    }
  };

  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setSubmitting(true);
    try {
      await db.inviteMemberToOrganization(org.id, inviteEmail.trim(), user!.id);
      toast.success(`Invitation sent successfully to ${inviteEmail}`);
      setInviteEmail('');
    } catch (err: any) {
      toast.error(err.message || "Invitation failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!window.confirm("Are you sure you want to remove this member?")) return;
    try {
      await db.removeMemberFromOrganization(org.id, memberId, user!.id);
      toast.success("Member removed from organization.");
      loadData();
    } catch (err: any) {
      toast.error(err.message || "Failed to remove member.");
    }
  };

  const handleTransferOwnership = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferOwnerId) return;
    if (!window.confirm("Are you absolutely sure? This will demote you to a regular member and you cannot undo this.")) return;
    
    setSubmitting(true);
    try {
      await db.transferOrganizationOwnership(org.id, transferOwnerId, user!.id);
      toast.success("Organization ownership successfully transferred! 👑");
      setTransferOwnerId('');
      loadData();
    } catch (err: any) {
      toast.error(err.message || "Transfer failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      await db.updateOrganization(org.id, user!.id, {
        name,
        description,
        websiteUrl,
        email,
        location,
        socialTwitter,
        socialLinkedin
      });
      toast.success("Settings updated successfully!");
      loadData();
    } catch (err: any) {
      toast.error(err.message || "Update failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white pt-20 pb-20 font-sans">
      {/* Banner Cover Image */}
      <div className="relative h-48 md:h-64 lg:h-72 w-full bg-zinc-900 overflow-hidden">
        <img 
          src={org.coverImageUrl || 'https://picsum.photos/seed/org/1200/400'} 
          alt="Organization Cover" 
          className="w-full h-full object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-transparent to-black/40"></div>
        
        {/* Back Button */}
        <button 
          onClick={() => navigate(-1)} 
          className="absolute top-6 left-6 z-10 w-9 h-9 rounded-full bg-black/60 backdrop-blur-md border border-[#2A2A2A] text-zinc-400 hover:text-white flex items-center justify-center transition-all cursor-pointer"
        >
          <ArrowLeft size={16} />
        </button>
      </div>

      {/* Profile Info Overlay */}
      <div className="max-w-6xl mx-auto px-4 md:px-8 -mt-20 md:-mt-24 relative z-10">
        <div className="flex flex-col md:flex-row items-start md:items-end gap-6 justify-between border-b border-[#2A2A2A] pb-8">
          <div className="flex flex-col md:flex-row items-start md:items-end gap-5">
            <div className="w-24 h-24 md:w-32 md:h-32 rounded-3xl bg-[#131313] border-4 border-[#050505] p-1 shadow-2xl shrink-0 overflow-hidden">
              <img 
                src={org.logoUrl || `https://api.dicebear.com/9.x/identicon/svg?seed=${org.name}`} 
                alt={org.name} 
                className="w-full h-full object-cover rounded-2xl"
              />
            </div>
            <div className="space-y-2 mt-2">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl md:text-3xl lg:text-4xl font-sans font-black tracking-tight leading-none text-white">{org.name}</h1>
                {org.verified && (
                  <Badge className="bg-[#c9ff00]/10 text-[#c9ff00] border border-[#c9ff00]/30 font-bold text-[10px]">
                    Verified Org
                  </Badge>
                )}
                <Badge variant="secondary" className="border border-zinc-800 text-zinc-400 text-[10px]">
                  {org.type}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-zinc-400">
                {org.location && (
                  <div className="flex items-center gap-1">
                    <MapPin size={12} className="text-[#c9ff00]" />
                    <span>{org.location}</span>
                  </div>
                )}
                <div className="flex items-center gap-1.5">
                  <Users size={12} className="text-[#c9ff00]" />
                  <span>{members.length} Members</span>
                  <span className="text-zinc-600">&bull;</span>
                  <span>{org.followers?.length || 0} Followers</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0 w-full md:w-auto mt-4 md:mt-0">
            {user && (
              <Button
                variant={isFollowing ? "secondary" : "primary"}
                onClick={handleFollowToggle}
                className="flex-1 md:flex-initial h-11 px-5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5"
              >
                <Heart size={14} className={isFollowing ? "fill-current text-[#c9ff00]" : ""} />
                <span>{isFollowing ? 'Following' : 'Follow Org'}</span>
              </Button>
            )}
            
            {isMember && (
              <Link to={`/create-event?orgId=${org.id}`} className="flex-1 md:flex-initial">
                <Button variant="primary" className="w-full h-11 px-5 rounded-xl bg-[#c9ff00] text-black hover:bg-[#b1e500] font-black text-xs flex items-center justify-center gap-1.5">
                  <Calendar size={14} />
                  <span>Host Event</span>
                </Button>
              </Link>
            )}
          </div>
        </div>

        {/* Tab Headers */}
        <div className="flex border-b border-[#2A2A2A] mt-8 gap-6 overflow-x-auto scrollbar-none shrink-0">
          {(['overview', 'members', 'events', isOwner ? 'settings' : null].filter(Boolean) as string[]).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab as any)}
              className={`pb-4 text-xs font-bold uppercase tracking-wider relative transition-colors cursor-pointer select-none whitespace-nowrap ${
                activeTab === tab ? 'text-[#c9ff00]' : 'text-zinc-500 hover:text-white'
              }`}
            >
              {tab}
              {activeTab === tab && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#c9ff00] rounded-full"></div>
              )}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="py-8">
          
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-8 space-y-6 text-left">
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider">About Organization</h3>
                  <p className="text-zinc-300 text-sm leading-relaxed whitespace-pre-wrap">{org.description}</p>
                </div>

                {/* Social Connects */}
                <div className="space-y-4 pt-4 border-t border-[#2A2A2A]">
                  <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider">Organization Context</h3>
                  <div className="flex flex-col gap-3 text-xs text-zinc-400">
                    {org.websiteUrl && (
                      <a href={org.websiteUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2.5 hover:text-[#c9ff00] transition-colors w-fit">
                        <LinkIcon size={14} className="text-zinc-500" />
                        <span>{org.websiteUrl}</span>
                      </a>
                    )}
                    {org.email && (
                      <a href={`mailto:${org.email}`} className="flex items-center gap-2.5 hover:text-[#c9ff00] transition-colors w-fit">
                        <Mail size={14} className="text-zinc-500" />
                        <span>{org.email}</span>
                      </a>
                    )}
                    {org.socialTwitter && (
                      <a href={org.socialTwitter} target="_blank" rel="noreferrer" className="flex items-center gap-2.5 hover:text-[#c9ff00] transition-colors w-fit">
                        <Twitter size={14} className="text-zinc-500" />
                        <span>Twitter Profile</span>
                      </a>
                    )}
                    {org.socialLinkedin && (
                      <a href={org.socialLinkedin} target="_blank" rel="noreferrer" className="flex items-center gap-2.5 hover:text-[#c9ff00] transition-colors w-fit">
                        <Linkedin size={14} className="text-zinc-500" />
                        <span>LinkedIn Page</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {/* Sidebar */}
              <div className="lg:col-span-4 space-y-6">
                <Card className="bg-[#131313] border border-[#2A2A2A] rounded-2xl p-6 text-left">
                  <h3 className="text-xs font-bold text-[#c9ff00] uppercase tracking-wider mb-4">Leadership Workspace</h3>
                  {isOwner ? (
                    <div className="space-y-3 text-xs">
                      <div className="flex items-center gap-2 text-emerald-400">
                        <Shield size={14} />
                        <span className="font-semibold">You own this organization</span>
                      </div>
                      <p className="text-zinc-500 leading-normal">As the owner, you can edit settings, invite teammates, configure permissions, or transfer ownership.</p>
                      <Button variant="outline" onClick={() => setActiveTab('settings')} className="w-full h-9 text-[11px] rounded-lg mt-2">
                        Configure Settings &rarr;
                      </Button>
                    </div>
                  ) : isMember ? (
                    <div className="space-y-3 text-xs">
                      <div className="flex items-center gap-2 text-[#c9ff00]">
                        <Check size={14} />
                        <span className="font-semibold">You are a Member</span>
                      </div>
                      <p className="text-zinc-500 leading-normal">You can host and coordinate events representing this brand organization.</p>
                    </div>
                  ) : (
                    <div className="space-y-2 text-xs">
                      <p className="text-zinc-500 leading-normal">This is a public organization. Follow them to keep track of upcoming events, hackathons, and activities.</p>
                    </div>
                  )}
                </Card>
              </div>
            </div>
          )}

          {/* TAB 2: MEMBERS & INVITATIONS */}
          {activeTab === 'members' && (
            <div className="space-y-8 text-left">
              
              {/* Member Invitations (Visible only to owner) */}
              {isOwner && (
                <Card className="bg-[#131313] border border-[#2A2A2A] rounded-2xl p-6 md:p-8">
                  <div className="max-w-xl space-y-4">
                    <div>
                      <h3 className="text-base font-bold text-white flex items-center gap-2">
                        <UserPlus size={18} className="text-[#c9ff00]" />
                        <span>Invite Member</span>
                      </h3>
                      <p className="text-xs text-zinc-500 mt-1">Add core members, leaders, or sponsors by typing their account emails below.</p>
                    </div>

                    <form onSubmit={handleInviteMember} className="flex gap-3">
                      <input
                        type="email"
                        required
                        value={inviteEmail}
                        onChange={e => setInviteEmail(e.target.value)}
                        placeholder="co-conspirator@email.com"
                        className="flex-1 h-11 px-4 bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] text-sm text-white"
                      />
                      <Button 
                        type="submit" 
                        variant="primary" 
                        disabled={submitting}
                        className="h-11 px-6 rounded-xl font-bold text-xs shrink-0 flex items-center gap-1.5"
                      >
                        <Send size={13} />
                        <span>Invite</span>
                      </Button>
                    </form>
                  </div>
                </Card>
              )}

              {/* Members List */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider">Active Members ({members.length})</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {members.map(member => (
                    <Card key={member.user.id} className="bg-[#131313] border border-[#2A2A2A] rounded-2xl p-4 flex items-center gap-4 justify-between relative group">
                      <div className="flex items-center gap-3">
                        <img 
                          src={member.user.avatarUrl} 
                          alt={member.user.name} 
                          className="w-11 h-11 rounded-full object-cover"
                        />
                        <div>
                          <h4 className="text-sm font-bold text-white leading-none flex items-center gap-1.5">
                            <span>{member.user.name}</span>
                            {member.user.id === org.ownerId && <Shield size={12} className="text-[#c9ff00]" />}
                          </h4>
                          <span className="text-zinc-500 text-xs block mt-1">{member.user.username || `@${member.user.id.slice(0, 6)}`}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <Badge variant={member.role === 'Owner' ? 'warning' : 'secondary'} className="text-[10px] uppercase font-bold py-1 px-2.5">
                          {member.role}
                        </Badge>

                        {isOwner && member.user.id !== org.ownerId && (
                          <button 
                            onClick={() => handleRemoveMember(member.user.id)}
                            className="p-2 bg-red-500/10 border border-red-500/20 hover:bg-red-500 hover:text-white transition-all text-red-400 rounded-lg cursor-pointer"
                            title="Remove Member"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              </div>

              {/* Transfer Ownership Form (Only for Owners) */}
              {isOwner && members.length > 1 && (
                <Card className="bg-[#131313] border border-red-500/25 rounded-2xl p-6 md:p-8 mt-12">
                  <div className="max-w-xl space-y-4">
                    <div>
                      <h3 className="text-base font-bold text-red-400 flex items-center gap-2">
                        <ShieldAlert size={18} />
                        <span>Danger Zone: Transfer Ownership</span>
                      </h3>
                      <p className="text-xs text-zinc-500 mt-1">This operation is irreversible. You will transfer all administrative keys of this organization.</p>
                    </div>

                    <form onSubmit={handleTransferOwnership} className="flex flex-col sm:flex-row gap-3">
                      <select
                        required
                        value={transferOwnerId}
                        onChange={e => setTransferOwnerId(e.target.value)}
                        className="flex-1 h-11 px-4 bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] text-sm text-white"
                      >
                        <option value="" disabled className="bg-zinc-900">Select new owner...</option>
                        {members
                          .filter(m => m.user.id !== user?.id)
                          .map(m => (
                            <option key={m.user.id} value={m.user.id} className="bg-zinc-900">
                              {m.user.name}
                            </option>
                          ))}
                      </select>
                      <Button 
                        type="submit" 
                        variant="primary" 
                        disabled={submitting}
                        className="h-11 px-6 bg-red-600 hover:bg-red-700 text-white border-none font-bold text-xs shrink-0"
                      >
                        Transfer Ownership
                      </Button>
                    </form>
                  </div>
                </Card>
              )}

            </div>
          )}

          {/* TAB 3: EVENTS HOSTED */}
          {activeTab === 'events' && (
            <div className="space-y-6 text-left">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider">Events Hosted ({events.length})</h3>
                {isMember && (
                  <Link to={`/create-event?orgId=${org.id}`}>
                    <Button variant="primary" className="h-9 px-4 rounded-lg bg-[#c9ff00] text-black hover:bg-[#b1e500] text-xs font-bold flex items-center gap-1.5">
                      <Calendar size={14} />
                      <span>Host Event</span>
                    </Button>
                  </Link>
                )}
              </div>

              {events.length === 0 ? (
                <div className="p-12 text-center bg-[#131313] border border-[#2A2A2A] rounded-2xl max-w-xl mx-auto space-y-4">
                  <Calendar size={36} className="mx-auto text-zinc-600" />
                  <div>
                    <h4 className="text-sm font-bold text-white">No events published yet</h4>
                    <p className="text-xs text-zinc-500 mt-1 leading-normal">When this organization creates events, conferences, or hackathons, they will show up here.</p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {events.map(event => (
                    <Link to={`/events/${event.id}`} key={event.id} className="block group">
                      <Card className="h-full bg-[#131313] border border-[#2A2A2A] group-hover:border-[#c9ff00]/60 transition-all rounded-2xl overflow-hidden flex flex-col">
                        <div className="h-36 bg-zinc-900 overflow-hidden relative">
                          <img 
                            src={event.imageUrl || 'https://picsum.photos/seed/event/400/200'} 
                            alt={event.name} 
                            className="w-full h-full object-cover group-hover:scale-105 transition-all duration-300"
                          />
                          <div className="absolute top-3 left-3">
                            <Badge variant={event.status === 'Live' ? 'success' : event.status === 'Upcoming' ? 'warning' : 'secondary'}>
                              {event.status}
                            </Badge>
                          </div>
                        </div>
                        <CardContent className="p-5 flex-1 flex flex-col justify-between space-y-4">
                          <div className="space-y-1.5">
                            <h4 className="text-sm font-bold text-white group-hover:text-[#c9ff00] transition-colors line-clamp-1">{event.name}</h4>
                            <p className="text-[11px] text-zinc-500 line-clamp-2 leading-relaxed">{event.description}</p>
                          </div>
                          
                          <div className="flex items-center justify-between text-[11px] text-zinc-400 pt-3 border-t border-[#2A2A2A]/40 shrink-0">
                            <span>{new Date(event.startDate).toLocaleDateString()}</span>
                            {event.category && (
                              <span className="text-[#c9ff00] font-semibold uppercase tracking-wider">{event.category}</span>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: SETTINGS (Owner Only) */}
          {activeTab === 'settings' && isOwner && (
            <div className="max-w-2xl mx-auto text-left">
              <form onSubmit={handleUpdateSettings} className="space-y-6">
                <Card className="bg-[#131313] border border-[#2A2A2A] rounded-2xl p-6 md:p-8 space-y-6">
                  <h3 className="text-sm font-bold text-[#c9ff00] uppercase tracking-wider border-b border-[#2A2A2A] pb-3">Edit Organization Profile</h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="col-span-2 space-y-1.5">
                      <label className="block text-xs font-semibold text-zinc-400">Organization Name</label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={e => setName(e.target.value)}
                        className="w-full h-11 px-4 bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] text-sm text-white"
                      />
                    </div>

                    <div className="col-span-2 space-y-1.5">
                      <label className="block text-xs font-semibold text-zinc-400">Description</label>
                      <textarea
                        required
                        rows={4}
                        value={description}
                        onChange={e => setDescription(e.target.value)}
                        className="w-full p-4 bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] text-sm text-white resize-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-zinc-400">Website URL</label>
                      <input
                        type="url"
                        value={websiteUrl}
                        onChange={e => setWebsiteUrl(e.target.value)}
                        className="w-full h-11 px-4 bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] text-sm text-white"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-zinc-400">Contact Email</label>
                      <input
                        type="email"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        className="w-full h-11 px-4 bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] text-sm text-white"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-zinc-400">HQ Location</label>
                      <input
                        type="text"
                        value={location}
                        onChange={e => setLocation(e.target.value)}
                        className="w-full h-11 px-4 bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] text-sm text-white"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-zinc-400">Twitter URL</label>
                      <input
                        type="url"
                        value={socialTwitter}
                        onChange={e => setSocialTwitter(e.target.value)}
                        className="w-full h-11 px-4 bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] text-sm text-white"
                      />
                    </div>

                    <div className="col-span-2 space-y-1.5">
                      <label className="block text-xs font-semibold text-zinc-400">LinkedIn URL</label>
                      <input
                        type="url"
                        value={socialLinkedin}
                        onChange={e => setSocialLinkedin(e.target.value)}
                        className="w-full h-11 px-4 bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-xl focus:outline-none focus:border-[#c9ff00] text-sm text-white"
                      />
                    </div>
                  </div>
                </Card>

                <div className="flex justify-end gap-3">
                  <Button
                    type="submit"
                    variant="primary"
                    disabled={submitting}
                    className="h-11 px-8 rounded-xl font-bold text-xs"
                  >
                    {submitting ? 'Saving...' : 'Save Settings'}
                  </Button>
                </div>
              </form>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

function LoaderComponent() {
  return (
    <div className="flex flex-col items-center gap-3">
      <Loader2Component className="w-8 h-8 animate-spin text-[#c9ff00]" />
      <span className="text-zinc-500 text-xs">Synchronizing organization...</span>
    </div>
  );
}

function Loader2Component({ className }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
  );
}
