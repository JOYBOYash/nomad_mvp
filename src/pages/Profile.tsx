import React, { useEffect, useState } from 'react';
import { useAuth } from '../lib/AuthContext';
import { db } from '../lib/db';
import { ParticipationBadge, Event, Organization, OrganizationType } from '../types';
import { Card, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { ShieldCheck, LogOut, Edit2, Github, Linkedin, Briefcase, Calendar, MapPin, CheckCircle, Users, Eye, Plus, Settings, Globe } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { formatDate } from '../lib/utils';
import { useNavigate, Link } from 'react-router-dom';
import { usePopup } from '../components/ui/PopupSystem';
import { toast } from 'react-hot-toast';

export function Profile() {
  const { user, logout, updateUser } = useAuth();
  const { showPopup } = usePopup();
  const navigate = useNavigate();
  const [stats, setStats] = useState({ joinedCount: 0, createdCount: 0, missionsCompleted: 0, badgesCount: 0 });
  const [badges, setBadges] = useState<(ParticipationBadge & { eventName: string })[]>([]);
  const [hostedEvents, setHostedEvents] = useState<Event[]>([]);
  const [joinedEvents, setJoinedEvents] = useState<Event[]>([]);
  const [activeTab, setActiveTab] = useState<'badges' | 'hosted' | 'joined' | 'teams'>('badges');
  
  // Real organizations/teams state
  const [teams, setTeams] = useState<Organization[]>([]);
  const [isCreatingTeam, setIsCreatingTeam] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamDesc, setNewTeamDesc] = useState('');
  const [newTeamType, setNewTeamType] = useState<OrganizationType>('Event Team');
  const [newTeamWebsite, setNewTeamWebsite] = useState('');
  const [creatingTeamLoading, setCreatingTeamLoading] = useState(false);
  
  // Profile editing state
  const [isEditing, setIsEditing] = useState(false);
  const [bio, setBio] = useState(user?.bio || '');
  const [githubUrl, setGithubUrl] = useState(user?.githubUrl || '');
  const [linkedinUrl, setLinkedinUrl] = useState(user?.linkedinUrl || '');
  const [isOpenToCoordinate, setIsOpenToCoordinate] = useState(user?.isOpenToCoordinate || false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      db.getParticipantStats(user.id).then((res: any) => {
        setStats({
          joinedCount: res.joinedCount || 0,
          createdCount: res.createdCount || 0,
          missionsCompleted: res.missionsCompleted || 0,
          badgesCount: res.badgesCount || 0
        });
      });
      db.getBadges(user.id).then(setBadges);
      
      // Fetch user's hosted events
      db.getEvents().then(all => {
        setHostedEvents(all.filter(e => e.creatorId === user.id));
      });

      // Fetch user's joined events
      db.getJoinedEvents(user.id).then(setJoinedEvents);

      // Fetch real teams / organizations
      db.getOrganizations().then(allOrgs => {
        setTeams(allOrgs);
      });

      // Synced edit fields
      setBio(user.bio || '');
      setGithubUrl(user.githubUrl || '');
      setLinkedinUrl(user.linkedinUrl || '');
      setIsOpenToCoordinate(user.isOpenToCoordinate || false);
    }
  }, [user]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const triggerLogoutConfirm = () => {
    showPopup({
      title: "Sign Out",
      message: "Are you sure you want to log out of your account?",
      type: "warning",
      confirmText: "Log Out",
      onConfirm: handleLogout
    });
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      await updateUser({
        bio,
        githubUrl,
        linkedinUrl,
        isOpenToCoordinate
      });
      setIsEditing(false);
      toast.success("Profile successfully updated!");
    } catch (e) {
      toast.error("Failed to update profile details.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleCoordinate = async (checked: boolean) => {
    setIsOpenToCoordinate(checked);
    try {
      await updateUser({ isOpenToCoordinate: checked });
      toast.success(checked ? "You are now marked available to coordinate!" : "Updated coordination status.");
    } catch (e) {
      toast.error("Failed to update status.");
    }
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeamName.trim()) {
      toast.error("Team name is required");
      return;
    }
    setCreatingTeamLoading(true);
    try {
      const newOrg = await db.createOrganization(
        user.id,
        newTeamName,
        newTeamDesc,
        newTeamType,
        undefined,
        newTeamWebsite || undefined
      );
      setTeams(prev => [newOrg, ...prev]);
      setIsCreatingTeam(false);
      setNewTeamName('');
      setNewTeamDesc('');
      setNewTeamType('Event Team');
      setNewTeamWebsite('');
      toast.success("Successfully created team/crew!");
    } catch (err) {
      toast.error("Failed to create team/crew.");
    } finally {
      setCreatingTeamLoading(false);
    }
  };

  if (!user) return null;

  return (
    <div className="space-y-10">
      {/* 1. Header Banner & Identity */}
      <section className="relative rounded-3xl overflow-hidden bg-[#131313] border border-[#2A2A2A] p-8 md:p-10 shadow-xl">
        <div 
          className="absolute inset-0 bg-[url('https://www.dropbox.com/scl/fi/64e0eg1jekudf83x9t1kd/hero.png?rlkey=ut9f7phsdi0tvcuh5kjbny2yb&st=5iv598zs&raw=1')] bg-cover bg-center opacity-30 pointer-events-none"
          id="profileCoverImage"
        ></div>
        <div className="absolute inset-0 bg-gradient-to-r from-black via-black/80 to-transparent pointer-events-none"></div>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,rgba(201,255,0,0.06)_0%,transparent_60%)] pointer-events-none"></div>
        <div className="flex flex-col md:flex-row items-center md:items-start justify-between gap-8 relative z-10">
          <div className="flex flex-col md:flex-row items-center gap-6 text-center md:text-left">
            <img 
              src={user.avatarUrl} 
              alt={user.name} 
              className="w-24 h-24 rounded-full border-4 border-zinc-900 object-cover shadow-lg" 
            />
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
                <h1 className="text-3xl font-sans font-bold text-white tracking-tight leading-tight">{user.name}</h1>
                {isOpenToCoordinate && (
                  <span className="px-2.5 py-0.5 bg-[#c9ff00]/10 text-[#c9ff00] border border-[#c9ff00]/20 text-[10px] font-bold uppercase rounded-full tracking-wider">
                    Available to Coordinate
                  </span>
                )}
              </div>
              <p className="text-zinc-400 text-sm font-medium">{user.email}</p>
              
              {/* Quick Summary Badges */}
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 pt-2">
                <div className="text-xs text-zinc-400 bg-[#1A1A1A]/60 px-3 py-1.5 rounded-lg border border-[#2A2A2A]/40 flex items-center gap-1.5">
                  <ShieldCheck size={13} className="text-[#c9ff00]" />
                  <span>{stats.badgesCount}</span>
                </div>
                <div className="text-xs text-zinc-400 bg-[#1A1A1A]/60 px-3 py-1.5 rounded-lg border border-[#2A2A2A]/40 flex items-center gap-1.5">
                  <Briefcase size={13} className="text-[#c9ff00]" />
                  <span>{stats.createdCount}</span>
                </div>
                
                {/* Compact Edit Profile Icon Button */}
                <Button 
                  variant="outline" 
                  onClick={() => setIsEditing(!isEditing)} 
                  className="h-7 w-7 p-0 rounded-lg border border-[#2A2A2A]/40 bg-[#1A1A1A]/60 text-zinc-400 hover:text-[#c9ff00]"
                  title={isEditing ? 'Cancel Edit' : 'Edit Profile'}
                >
                  <Edit2 size={12} />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Asymmetric Dual Column Dashboard Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column (4-span on desktop): Info, Socials, Status */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Editing Interface (AnimatePresence) */}
          <AnimatePresence mode="wait">
            {isEditing ? (
              <motion.div 
                key="edit-card"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <Card className="bg-[#131313] border border-[#2A2A2A] rounded-2xl shadow-sm">
                  <CardContent className="p-6 space-y-4">
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider">Edit Bio & Links</h3>
                    
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-zinc-500 uppercase">Short Bio</label>
                      <textarea
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        rows={3}
                        className="w-full px-3 py-2 bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-xl text-white font-sans text-xs focus:outline-none focus:border-[#c9ff00] resize-none"
                        placeholder="Tell the community about yourself..."
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-zinc-500 uppercase">GitHub Profile URL</label>
                      <input
                        type="url"
                        value={githubUrl}
                        onChange={(e) => setGithubUrl(e.target.value)}
                        className="w-full px-3 py-2 bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-xl text-white font-sans text-xs focus:outline-none focus:border-[#c9ff00]"
                        placeholder="https://github.com/your-username"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-zinc-500 uppercase">LinkedIn Profile URL</label>
                      <input
                        type="url"
                        value={linkedinUrl}
                        onChange={(e) => setLinkedinUrl(e.target.value)}
                        className="w-full px-3 py-2 bg-[#1A1A1A]/40 border border-[#2A2A2A] rounded-xl text-white font-sans text-xs focus:outline-none focus:border-[#c9ff00]"
                        placeholder="https://linkedin.com/in/your-username"
                      />
                    </div>

                    <Button 
                      onClick={handleSaveProfile} 
                      disabled={saving}
                      className="w-full h-10 text-xs font-semibold mt-2"
                    >
                      {saving ? "Saving..." : "Save Changes"}
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            ) : (
              <motion.div 
                key="view-card"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                {/* Short Bio Card */}
                <Card className="bg-[#131313] border border-[#2A2A2A] rounded-2xl shadow-sm">
                  <CardContent className="p-6 space-y-4">
                    <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">About Me</h3>
                    <p className="text-sm text-[#D0D0D0] leading-relaxed">
                      {user.bio || "No biography provided yet. Click 'Edit Profile' to add one."}
                    </p>
                  </CardContent>
                </Card>

                {/* Social Links Card */}
                <Card className="bg-[#131313] border border-[#2A2A2A] rounded-2xl shadow-sm">
                  <CardContent className="p-6 space-y-4">
                    <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Social Accounts</h3>
                    <div className="space-y-3">
                      {user.githubUrl ? (
                        <a href={user.githubUrl} target="_blank" rel="noreferrer" className="flex items-center gap-3 text-xs text-zinc-300 hover:text-white transition-colors">
                          <div className="w-8 h-8 rounded-lg bg-[#1A1A1A] border border-[#2A2A2A] flex items-center justify-center">
                            <Github size={14} />
                          </div>
                          <span className="truncate font-mono">{user.githubUrl.replace('https://', '')}</span>
                        </a>
                      ) : (
                        <div className="flex items-center gap-3 text-xs text-zinc-500">
                          <div className="w-8 h-8 rounded-lg bg-[#1A1A1A]/30 border border-[#2A2A2A]/40 flex items-center justify-center">
                            <Github size={14} className="opacity-40" />
                          </div>
                          <span>GitHub unconnected</span>
                        </div>
                      )}

                      {user.linkedinUrl ? (
                        <a href={user.linkedinUrl} target="_blank" rel="noreferrer" className="flex items-center gap-3 text-xs text-zinc-300 hover:text-white transition-colors">
                          <div className="w-8 h-8 rounded-lg bg-[#1A1A1A] border border-[#2A2A2A] flex items-center justify-center">
                            <Linkedin size={14} />
                          </div>
                          <span className="truncate font-mono">{user.linkedinUrl.replace('https://', '')}</span>
                        </a>
                      ) : (
                        <div className="flex items-center gap-3 text-xs text-zinc-500">
                          <div className="w-8 h-8 rounded-lg bg-[#1A1A1A]/30 border border-[#2A2A2A]/40 flex items-center justify-center">
                            <Linkedin size={14} className="opacity-40" />
                          </div>
                          <span>LinkedIn unconnected</span>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Coordination Availability Card */}
          <Card className="bg-[#131313] border border-[#2A2A2A] rounded-2xl shadow-sm">
            <CardContent className="p-6 space-y-4">
              <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Coordinating Role</h3>
              <div className="flex items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <span className="text-xs font-bold text-white block">Available to Coordinate</span>
                  <span className="text-[11px] text-zinc-400 block">Allow creators to recruit you to run operations.</span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={isOpenToCoordinate} 
                    onChange={(e) => handleToggleCoordinate(e.target.checked)}
                    className="sr-only peer" 
                  />
                  <div className="w-9 h-5 bg-zinc-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-zinc-400 after:border-zinc-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#c9ff00] peer-checked:after:bg-black"></div>
                </label>
              </div>
            </CardContent>
          </Card>

          {/* Sidebar Bottom Logout Button */}
          <Button 
            variant="danger" 
            onClick={triggerLogoutConfirm} 
            className="w-full h-11 text-xs font-bold border border-red-500/20 bg-red-950/10 text-red-400 hover:bg-red-950/20 rounded-2xl flex items-center justify-center gap-2 shadow cursor-pointer transition-all active:scale-[0.98]"
          >
            <LogOut size={13} />
            <span>Logout Account</span>
          </Button>
        </div>

        {/* Right Column (8-span on desktop): Modular Tabs Panel */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Tab Selection Row */}
          <div className="sm:hidden block">
            <label htmlFor="tab-select" className="sr-only">Select Tab</label>
            <select
              id="tab-select"
              value={activeTab}
              onChange={(e) => setActiveTab(e.target.value as 'badges' | 'hosted' | 'joined' | 'teams')}
              className="w-full px-4 py-3 bg-[#131313] border border-[#2A2A2A] rounded-xl text-white font-sans text-xs font-bold focus:outline-none focus:border-[#c9ff00] cursor-pointer"
            >
              <option value="badges">🛡️ Badge Gallery</option>
              <option value="hosted">💼 Hosted Events</option>
              <option value="joined">📅 Joined Events & Invites</option>
              <option value="teams">👥 Collaborative Crews</option>
            </select>
          </div>

          <div className="hidden sm:flex items-center gap-1 bg-[#131313] p-1 border border-[#2A2A2A] rounded-xl overflow-x-auto scrollbar-none">
            <button
              onClick={() => setActiveTab('badges')}
              className={`flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-all shrink-0 cursor-pointer ${
                activeTab === 'badges' ? 'bg-[#1A1A1A] text-white border border-[#2A2A2A]' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <ShieldCheck size={14} className={activeTab === 'badges' ? 'text-[#c9ff00]' : ''} />
              <span>Badge Gallery</span>
            </button>
            <button
              onClick={() => setActiveTab('hosted')}
              className={`flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-all shrink-0 cursor-pointer ${
                activeTab === 'hosted' ? 'bg-[#1A1A1A] text-white border border-[#2A2A2A]' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <Briefcase size={14} className={activeTab === 'hosted' ? 'text-[#c9ff00]' : ''} />
              <span>Hosted Events</span>
            </button>
            <button
              onClick={() => setActiveTab('joined')}
              className={`flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-all shrink-0 cursor-pointer ${
                activeTab === 'joined' ? 'bg-[#1A1A1A] text-white border border-[#2A2A2A]' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <Calendar size={14} className={activeTab === 'joined' ? 'text-[#c9ff00]' : ''} />
              <span>Joined Events</span>
            </button>
            <button
              onClick={() => setActiveTab('teams')}
              className={`flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-all shrink-0 cursor-pointer ${
                activeTab === 'teams' ? 'bg-[#1A1A1A] text-white border border-[#2A2A2A]' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <Users size={14} className={activeTab === 'teams' ? 'text-[#c9ff00]' : ''} />
              <span>Past Teams</span>
            </button>
          </div>

          {/* Active Tab Interface Panels */}
          <div className="min-h-[300px]">
            <AnimatePresence mode="wait">
              
              {/* Gallery Tab */}
              {activeTab === 'badges' && (
                <motion.div
                  key="badges-panel"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-4"
                >
                  <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 pb-2">
                    <div>
                      <h2 className="text-xl font-sans font-bold text-white tracking-tight">Credentials & Verification Badges</h2>
                      <p className="text-xs text-zinc-500 mt-0.5">Authentic proofs of event participation and milestones achieved.</p>
                    </div>
                  </div>

                  {badges.length === 0 ? (
                    <div className="p-12 border border-dashed border-[#2A2A2A] rounded-2xl text-center text-zinc-500 bg-[#131313]/50">
                      <ShieldCheck size={40} className="mx-auto text-zinc-700 mb-3" />
                      <h4 className="text-sm font-bold text-white">No Credentials Found</h4>
                      <p className="text-xs text-zinc-500 mt-1">Participate in events and complete assigned missions to start collecting badges.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {badges.map((b, i) => (
                        <motion.div 
                          key={b.id} 
                          initial={{ opacity: 0, y: 5 }} 
                          animate={{ opacity: 1, y: 0 }} 
                          transition={{ delay: i * 0.05 }}
                        >
                          <Card className="bg-[#131313] border border-[#2A2A2A] p-5 rounded-2xl flex items-center gap-4 hover:border-[#c9ff00]/40 transition-colors">
                            <div className="w-12 h-12 rounded-xl bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center shrink-0">
                              <ShieldCheck size={24} className="text-yellow-500" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <h3 className="font-bold text-sm text-white truncate">{b.badgeTitle}</h3>
                              <p className="text-xs text-zinc-400 truncate">{b.eventName}</p>
                              <span className="text-[10px] text-zinc-600 block mt-1 font-mono uppercase tracking-wider">{formatDate(b.issueDate)}</span>
                            </div>
                          </Card>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}

              {/* Hosted Events Tab */}
              {activeTab === 'hosted' && (
                <motion.div
                  key="hosted-panel"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-4"
                >
                  <div className="flex justify-between items-center pb-2">
                    <div>
                      <h2 className="text-xl font-sans font-bold text-white tracking-tight">Hosted Experiences</h2>
                      <p className="text-xs text-zinc-500 mt-0.5 font-medium">Events that you have organized and operate.</p>
                    </div>
                    <Link to="/create-event">
                      <Button variant="primary" className="h-9 px-4 rounded-xl text-xs font-semibold">
                        <Plus size={14} className="mr-1" /> Create
                      </Button>
                    </Link>
                  </div>

                  {hostedEvents.length === 0 ? (
                    <div className="p-12 border border-dashed border-[#2A2A2A] rounded-2xl text-center text-zinc-500 bg-[#131313]/50">
                      <Briefcase size={40} className="mx-auto text-zinc-700 mb-3" />
                      <h4 className="text-sm font-bold text-white">No Hosted Events</h4>
                      <p className="text-xs text-zinc-500 mt-1">Host your first hackathon, meet-up, or design sprint in seconds.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {hostedEvents.map((event) => (
                        <Card key={event.id} className="bg-[#131313] border border-[#2A2A2A] overflow-hidden rounded-2xl hover:border-[#c9ff00]/40 transition-all flex flex-col justify-between">
                          <div className="p-5 space-y-3">
                            <div className="flex justify-between items-center">
                              <span className="px-2 py-0.5 bg-zinc-800 text-[10px] text-zinc-300 border border-[#2A2A2A] rounded-md font-semibold font-mono">{event.status}</span>
                              <span className="text-xs font-bold text-[#c9ff00] font-sans uppercase tracking-wider">{event.category}</span>
                            </div>
                            <h3 className="font-bold text-sm text-white line-clamp-1">{event.name}</h3>
                            <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">{event.description}</p>
                          </div>
                          
                          <div className="p-4 bg-[#1A1A1A]/40 border-t border-[#2A2A2A] flex items-center justify-between text-xs">
                            <span className="text-zinc-500 font-medium font-mono">{formatDate(event.startDate)}</span>
                            <Link to={`/events/${event.id}`}>
                              <Button variant="secondary" className="h-8 px-3 rounded-lg text-[11px] font-bold">
                                <Settings size={12} className="mr-1" /> Manage
                              </Button>
                            </Link>
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}

              {/* Joined Events Tab */}
              {activeTab === 'joined' && (
                <motion.div
                  key="joined-panel"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-4"
                >
                  <div className="flex justify-between items-center pb-2">
                    <div>
                      <h2 className="text-xl font-sans font-bold text-white tracking-tight">My Registrations & Invites</h2>
                      <p className="text-xs text-zinc-500 mt-0.5 font-medium">Experiences you have joined and are participating in.</p>
                    </div>
                  </div>

                  {joinedEvents.length === 0 ? (
                    <div className="p-12 border border-dashed border-[#2A2A2A] rounded-2xl text-center text-zinc-500 bg-[#131313]/50">
                      <Calendar size={40} className="mx-auto text-zinc-700 mb-3" />
                      <h4 className="text-sm font-bold text-white">No Registered Events</h4>
                      <p className="text-xs text-zinc-500 mt-1">Explore our discover feed to locate upcoming programs and register.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {joinedEvents.map((event) => (
                        <Card key={event.id} className="bg-[#131313] border border-[#2A2A2A] overflow-hidden rounded-2xl hover:border-[#c9ff00]/40 transition-all flex flex-col justify-between">
                          <div className="p-5 space-y-3">
                            <div className="flex justify-between items-center">
                              <span className="px-2 py-0.5 bg-[#c9ff00]/10 text-[#c9ff00] text-[10px] border border-[#c9ff00]/20 rounded-md font-semibold">Registered</span>
                              <span className="text-xs font-bold text-zinc-400 font-sans uppercase tracking-wider">{event.category}</span>
                            </div>
                            <h3 className="font-bold text-sm text-white line-clamp-1">{event.name}</h3>
                            <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">{event.description}</p>
                          </div>
                          
                          <div className="p-4 bg-[#1A1A1A]/40 border-t border-[#2A2A2A] flex items-center justify-between text-xs">
                            <span className="text-zinc-500 font-medium font-mono">{formatDate(event.startDate)}</span>
                            <Link to={`/events/${event.id}`}>
                              <Button variant="outline" className="h-8 px-3 rounded-lg text-[11px] font-semibold">
                                <Eye size={12} className="mr-1" /> View Program
                              </Button>
                            </Link>
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}

              {/* Past Teams Tab */}
              {activeTab === 'teams' && (
                <motion.div
                  key="teams-panel"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6"
                >
                  <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                    <div>
                      <h2 className="text-xl font-sans font-bold text-white tracking-tight">Collaborative Crews</h2>
                      <p className="text-xs text-zinc-500 mt-0.5">Organizers and project collectives you have previously worked with.</p>
                    </div>
                    <Button 
                      variant={isCreatingTeam ? "outline" : "primary"}
                      onClick={() => setIsCreatingTeam(!isCreatingTeam)}
                      className="h-9 px-4 rounded-xl text-xs font-semibold self-start sm:self-auto"
                    >
                      {isCreatingTeam ? 'Cancel' : (
                        <>
                          <Plus size={14} className="mr-1" /> Create Team
                        </>
                      )}
                    </Button>
                  </div>

                  {/* Create Team Form Panel */}
                  <AnimatePresence mode="wait">
                    {isCreatingTeam && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden"
                      >
                        <Card className="bg-[#18181B] border border-[#2A2A2A] rounded-2xl">
                          <CardContent className="p-6">
                            <form onSubmit={handleCreateTeam} className="space-y-4">
                              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Establish a New Team / Crew</h3>
                              
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                  <label className="text-[11px] font-bold text-zinc-400 uppercase">Team Name</label>
                                  <input
                                    type="text"
                                    value={newTeamName}
                                    onChange={(e) => setNewTeamName(e.target.value)}
                                    required
                                    className="w-full px-3 py-2 bg-[#1A1A1A]/60 border border-[#2A2A2A] rounded-xl text-white font-sans text-xs focus:outline-none focus:border-[#c9ff00]"
                                    placeholder="e.g., Nomad Hack Crew"
                                  />
                                </div>

                                <div className="space-y-1.5">
                                  <label className="text-[11px] font-bold text-zinc-400 uppercase">Team Type</label>
                                  <select
                                    value={newTeamType}
                                    onChange={(e) => setNewTeamType(e.target.value as OrganizationType)}
                                    className="w-full px-3 py-2 bg-[#1A1A1A]/60 border border-[#2A2A2A] rounded-xl text-white font-sans text-xs focus:outline-none focus:border-[#c9ff00]"
                                  >
                                    <option value="Event Team">Event Team</option>
                                    <option value="Community">Community</option>
                                    <option value="Student Club">Student Club</option>
                                    <option value="Company">Company</option>
                                  </select>
                                </div>
                              </div>

                              <div className="space-y-1.5">
                                <label className="text-[11px] font-bold text-zinc-400 uppercase">Description</label>
                                <textarea
                                  value={newTeamDesc}
                                  onChange={(e) => setNewTeamDesc(e.target.value)}
                                  rows={3}
                                  className="w-full px-3 py-2 bg-[#1A1A1A]/60 border border-[#2A2A2A] rounded-xl text-white font-sans text-xs focus:outline-none focus:border-[#c9ff00] resize-none"
                                  placeholder="Describe the mission and focus of this crew..."
                                />
                              </div>

                              <div className="space-y-1.5">
                                <label className="text-[11px] font-bold text-zinc-400 uppercase">Website URL (Optional)</label>
                                <input
                                  type="url"
                                  value={newTeamWebsite}
                                  onChange={(e) => setNewTeamWebsite(e.target.value)}
                                  className="w-full px-3 py-2 bg-[#1A1A1A]/60 border border-[#2A2A2A] rounded-xl text-white font-sans text-xs focus:outline-none focus:border-[#c9ff00]"
                                  placeholder="https://example.com"
                                />
                              </div>

                              <Button 
                                type="submit" 
                                disabled={creatingTeamLoading}
                                className="w-full h-10 text-xs font-semibold"
                              >
                                {creatingTeamLoading ? "Establishing Crew..." : "Save and Persist Crew"}
                              </Button>
                            </form>
                          </CardContent>
                        </Card>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {teams.length === 0 ? (
                    <div className="p-12 border border-dashed border-[#2A2A2A] rounded-2xl text-center text-zinc-500 bg-[#131313]/50">
                      <Users size={40} className="mx-auto text-zinc-700 mb-3" />
                      <h4 className="text-sm font-bold text-white">No Teams Established Yet</h4>
                      <p className="text-xs text-zinc-500 mt-1">Create your first collaborative crew above to persist your tech or design syndicate.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {teams.map((team, i) => {
                        const isOwner = team.ownerId === user.id;
                        return (
                          <motion.div 
                            key={team.id}
                            initial={{ opacity: 0, y: 5 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.05 }}
                          >
                            <Card className="bg-[#131313] border border-[#2A2A2A] p-5 rounded-2xl flex flex-col justify-between hover:border-[#c9ff00]/40 transition-colors h-full min-h-[140px]">
                              <div className="flex items-start gap-4 min-w-0">
                                <img 
                                  src={team.logoUrl || `https://api.dicebear.com/9.x/shapes/svg?seed=${team.id}`} 
                                  alt={team.name} 
                                  className="w-12 h-12 rounded-xl border border-[#2A2A2A] bg-zinc-900 object-cover shrink-0" 
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <h3 className="font-bold text-sm text-white truncate">{team.name}</h3>
                                    {isOwner && (
                                      <span className="px-1.5 py-0.5 bg-[#c9ff00]/10 text-[#c9ff00] border border-[#c9ff00]/20 text-[9px] font-bold uppercase rounded font-mono">
                                        Owner
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[10px] text-[#c9ff00] font-semibold uppercase tracking-wider mt-0.5">{team.type}</p>
                                  <p className="text-xs text-zinc-400 mt-1 line-clamp-2 leading-relaxed">{team.description}</p>
                                </div>
                              </div>
                              
                              <div className="flex items-center justify-between border-t border-[#2A2A2A]/40 pt-3 mt-3 text-[10px]">
                                {team.websiteUrl ? (
                                  <a 
                                    href={team.websiteUrl} 
                                    target="_blank" 
                                    rel="noreferrer" 
                                    className="flex items-center gap-1 text-zinc-500 hover:text-[#c9ff00] transition-colors"
                                  >
                                    <Globe size={11} />
                                    <span className="truncate max-w-[120px] font-mono">{team.websiteUrl.replace('https://', '').replace('http://', '')}</span>
                                  </a>
                                ) : (
                                  <span className="text-zinc-600 font-mono">No website</span>
                                )}
                                <span className="bg-zinc-900 text-zinc-400 border border-[#2A2A2A] px-2 py-0.5 rounded font-mono">
                                  {team.membersCount || 1} members
                                </span>
                              </div>
                            </Card>
                          </motion.div>
                        );
                      })}
                    </div>
                  )}
                </motion.div>
              )}

            </AnimatePresence>
          </div>
        </div>

      </div>
    </div>
  );
}
