import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';
import { db } from '../lib/db';
import { Card, CardHeader, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Calendar, MapPin, Users, Award, Sparkles, Shield, DollarSign, 
  Globe, Share2, CheckCircle, AlertCircle, ArrowLeft, ArrowRight, 
  Plus, Trash2, HelpCircle, Send, FileText, Layers, Settings,
  Check, Loader2, Info, Building2, Ticket, Share
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { Event, Organization, TimelineItemType, ReferralTier } from '../types';

const EVENT_CLASSIFICATIONS = [
  'Hackathon', 'Conference', 'Workshop', 'Meetup', 'Symposium',
  'Club Event', 'Music Festival', 'Food Festival', 'Expo', 'Career Fair',
  'Competition', 'Bootcamp', 'Hybrid', 'Virtual', 'In Person'
];

const CATEGORIES = [
  'Technology', 'Developer', 'Gaming', 'AI & ML', 'Web3', 
  'Music', 'Arts & Culture', 'Sports & Fitness', 'Business & Startup',
  'Design', 'Education', 'Social & Networking', 'Community'
];

interface WizardState {
  // Step 1: Basic Information
  name: string;
  shortName: string;
  description: string;
  imageUrl: string;
  bannerUrl: string;
  logoUrl: string;
  organizationId: string;
  category: string;
  subcategory: string;
  tags: string;
  visibility: 'Public' | 'Private' | 'Invite Only';

  // Step 2: Event Classification
  eventTypes: string[];

  // Step 3: Registration Configuration
  regType: 'Solo' | 'Group' | 'Solo + Group';
  regStatus: 'Open' | 'Upcoming' | 'Closed' | 'Waitlist' | 'Approval Required';
  maxRegistrations: number;
  registrationOpens: string;
  registrationCloses: string;
  approvalRequired: boolean;
  waitlistEnabled: boolean;
  minTeamSize: number;
  maxTeamSize: number;
  allowTeamEdits: boolean;
  allowLateJoining: boolean;
  allowTeamMerge: boolean;
  teamLeaderPermissions: boolean;

  // Step 4: Venue & Accommodation
  venueName: string;
  venueAddress: string;
  venueCity: string;
  venueState: string;
  venueCountry: string;
  venuePostalCode: string;
  venueMapsUrl: string;
  lat: string;
  lng: string;
  onlineMeetingUrl: string;
  accommodationProvided: boolean;
  accommodationCost: number;
  accommodationContactPerson: string;
  accommodationPhone: string;
  accommodationEmail: string;

  // Step 5: Timeline Builder
  startDate: string;
  endDate: string;
  timelineItems: {
    id: string;
    title: string;
    description: string;
    location: string;
    date: string;
    startTime: string;
    endTime: string;
    category: TimelineItemType;
  }[];

  // Step 6: Registration Fees & Payments
  feeMode: 'Free' | 'Paid' | 'Donation';
  currency: string;
  soloFee: number;
  groupFee: number;
  taxPercent: number;
  convenienceFee: number;
  couponSupport: boolean;
  paymentMethods: ('UPI' | 'Cards' | 'Net Banking' | 'Wallet' | 'Offline')[];

  // Step 7: Referrals
  referralsEnabled: boolean;
  referralRewardType: 'Tokens' | 'Discount' | 'Merch';
  maxReferralsPerUser: number;
  referralTiers: { minReferrals: number; rewardName: string; bonusTokens: number; rewardType: 'Token' | 'Badge' | 'Access' }[];

  // Step 8: Coordinators
  coordinatorInvites: {
    email: string;
    permissions: {
      manageParticipants: boolean;
      manageMissions: boolean;
      manageRewards: boolean;
      manageTimeline: boolean;
      publishUpdates: boolean;
      checkInParticipants: boolean;
      approveRegistrations: boolean;
    };
  }[];

  // Step 9: Mission Foundation
  missionAllowedTypes: ('Solo' | 'Group' | 'QR' | 'Photo' | 'Manual Verification' | 'Coordinator Verification')[];
  missionMaxCount: number;
  missionTokenPool: number;
  missionVisibility: 'Public' | 'Participants Only' | 'Locked';
  missionUnlockStrategy: 'All At Once' | 'Sequential' | 'Timed Release';

  // Step 10: Reward Foundation
  rewardCategories: ('Merchandise' | 'Food' | 'Experience' | 'Coupons' | 'Digital')[];
  rewardInventoryEnabled: boolean;
  rewardTokenEconomyEnabled: boolean;
  rewardPerUserLimit: number;

  // Step 11: Communication & Socials
  supportEmail: string;
  supportPhone: string;
  website: string;
  discordUrl: string;
  instagramUrl: string;
  linkedinUrl: string;
  twitterUrl: string;
  youtubeUrl: string;
  announcementPreferences: string;
}

const DEFAULT_WIZARD_STATE: WizardState = {
  name: '',
  shortName: '',
  description: '',
  imageUrl: '',
  bannerUrl: '',
  logoUrl: '',
  organizationId: '',
  category: 'Technology',
  subcategory: 'Software & Dev',
  tags: 'tech, community, nomad',
  visibility: 'Public',

  eventTypes: ['Hackathon', 'In Person'],

  regType: 'Solo + Group',
  regStatus: 'Open',
  maxRegistrations: 250,
  registrationOpens: new Date().toISOString().slice(0, 16),
  registrationCloses: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 16),
  approvalRequired: false,
  waitlistEnabled: true,
  minTeamSize: 2,
  maxTeamSize: 4,
  allowTeamEdits: true,
  allowLateJoining: false,
  allowTeamMerge: false,
  teamLeaderPermissions: true,

  venueName: '',
  venueAddress: '',
  venueCity: '',
  venueState: '',
  venueCountry: '',
  venuePostalCode: '',
  venueMapsUrl: '',
  lat: '',
  lng: '',
  onlineMeetingUrl: '',
  accommodationProvided: false,
  accommodationCost: 0,
  accommodationContactPerson: '',
  accommodationPhone: '',
  accommodationEmail: '',

  startDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 16),
  endDate: new Date(Date.now() + 9 * 86400000).toISOString().slice(0, 16),
  timelineItems: [],

  feeMode: 'Free',
  currency: 'USD',
  soloFee: 0,
  groupFee: 0,
  taxPercent: 0,
  convenienceFee: 0,
  couponSupport: false,
  paymentMethods: ['UPI', 'Cards'],

  referralsEnabled: true,
  referralRewardType: 'Tokens',
  maxReferralsPerUser: 10,
  referralTiers: [
    { minReferrals: 3, rewardName: 'Bronze Advocate', bonusTokens: 50, rewardType: 'Token' },
    { minReferrals: 5, rewardName: 'Silver Influencer', bonusTokens: 150, rewardType: 'Token' },
  ],

  coordinatorInvites: [],

  missionAllowedTypes: ['Solo', 'Group', 'QR', 'Photo', 'Coordinator Verification'],
  missionMaxCount: 15,
  missionTokenPool: 1000,
  missionVisibility: 'Public',
  missionUnlockStrategy: 'All At Once',

  rewardCategories: ['Merchandise', 'Coupons', 'Digital'],
  rewardInventoryEnabled: true,
  rewardTokenEconomyEnabled: true,
  rewardPerUserLimit: 3,

  supportEmail: '',
  supportPhone: '',
  website: '',
  discordUrl: '',
  instagramUrl: '',
  linkedinUrl: '',
  twitterUrl: '',
  youtubeUrl: '',
  announcementPreferences: 'Email & In-App'
};

const WIZARD_STEPS = [
  { id: 1, title: 'Basic Info', icon: FileText, description: 'Core branding & details' },
  { id: 2, title: 'Classification', icon: Layers, description: 'Event type & format' },
  { id: 3, title: 'Registration', icon: Ticket, description: 'Capacity & limits' },
  { id: 4, title: 'Venue', icon: MapPin, description: 'Location & maps' },
  { id: 5, title: 'Timeline', icon: Calendar, description: 'Schedule agenda' },
  { id: 6, title: 'Fees & Pay', icon: DollarSign, description: 'Pricing & gateways' },
  { id: 7, title: 'Referrals', icon: Share2, description: 'Incentives & tiers' },
  { id: 8, title: 'Coordinators', icon: Shield, description: 'Team permissions' },
  { id: 9, title: 'Missions', icon: Award, description: 'Tasks & points' },
  { id: 10, title: 'Rewards', icon: Sparkles, description: 'Token shop items' },
  { id: 11, title: 'Socials', icon: Globe, description: 'Support & links' },
  { id: 12, title: 'Review & Publish', icon: CheckCircle, description: 'Final launch check' },
];

export function CreateEvent() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [organizations, setOrganizations] = useState<Organization[]>([]);

  // Load state from localStorage draft if present
  const [wizard, setWizard] = useState<WizardState>(() => {
    try {
      const saved = localStorage.getItem('nomad_event_wizard_draft');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn("Failed to parse wizard draft", e);
    }
    return DEFAULT_WIZARD_STATE;
  });

  // Fetch Organizations
  useEffect(() => {
    db.getOrganizations().then(setOrganizations).catch(console.error);
  }, []);

  // Autosave to localStorage
  useEffect(() => {
    setIsSaving(true);
    const timer = setTimeout(() => {
      localStorage.setItem('nomad_event_wizard_draft', JSON.stringify(wizard));
      setIsSaving(false);
    }, 500);
    return () => clearTimeout(timer);
  }, [wizard]);

  const updateWizard = (field: keyof WizardState, value: any) => {
    setWizard(prev => ({ ...prev, [field]: value }));
  };

  const handleImageUpload = (field: 'imageUrl' | 'bannerUrl' | 'logoUrl', file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      toast.error("File size must be under 5MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      updateWizard(field, reader.result as string);
      toast.success(`${field} uploaded successfully!`);
    };
    reader.readAsDataURL(file);
  };

  // Step 5 Timeline Helper
  const [newTimeline, setNewTimeline] = useState({
    title: '',
    description: '',
    location: '',
    date: wizard.startDate ? wizard.startDate.split('T')[0] : '',
    startTime: '10:00',
    endTime: '12:00',
    category: 'Session' as TimelineItemType
  });

  const addTimelineItem = () => {
    if (!newTimeline.title) {
      toast.error("Please enter a title for the timeline item");
      return;
    }
    const item = {
      id: Math.random().toString(36).substring(2, 9),
      ...newTimeline
    };
    updateWizard('timelineItems', [...wizard.timelineItems, item]);
    setNewTimeline({
      title: '',
      description: '',
      location: '',
      date: wizard.startDate ? wizard.startDate.split('T')[0] : '',
      startTime: '10:00',
      endTime: '12:00',
      category: 'Session'
    });
    toast.success("Timeline entry added");
  };

  const removeTimelineItem = (id: string) => {
    updateWizard('timelineItems', wizard.timelineItems.filter(t => t.id !== id));
  };

  // Step 7 Referral Tier Helper
  const [newTier, setNewTier] = useState({
    minReferrals: 3,
    rewardName: '',
    bonusTokens: 100,
    rewardType: 'Token' as 'Token' | 'Badge' | 'Access'
  });

  const addReferralTier = () => {
    if (!newTier.rewardName) {
      toast.error("Please enter a reward name");
      return;
    }
    updateWizard('referralTiers', [...wizard.referralTiers, newTier]);
    setNewTier({ minReferrals: 5, rewardName: '', bonusTokens: 100, rewardType: 'Token' });
    toast.success("Referral tier added");
  };

  const removeReferralTier = (index: number) => {
    updateWizard('referralTiers', wizard.referralTiers.filter((_, i) => i !== index));
  };

  // Step 8 Coordinator Helper
  const [coordEmailInput, setCoordEmailInput] = useState('');
  const [coordPermsInput, setCoordPermsInput] = useState({
    manageParticipants: true,
    manageMissions: true,
    manageRewards: true,
    manageTimeline: true,
    publishUpdates: true,
    checkInParticipants: true,
    approveRegistrations: true
  });

  const addCoordinatorInvite = () => {
    if (!coordEmailInput || !coordEmailInput.includes('@')) {
      toast.error("Please enter a valid user email address");
      return;
    }
    if (wizard.coordinatorInvites.some(c => c.email.toLowerCase() === coordEmailInput.toLowerCase())) {
      toast.error("This coordinator is already in your invitation list");
      return;
    }
    updateWizard('coordinatorInvites', [
      ...wizard.coordinatorInvites, 
      { email: coordEmailInput.trim(), permissions: coordPermsInput }
    ]);
    setCoordEmailInput('');
    toast.success("Coordinator invite added to configuration!");
  };

  const removeCoordinatorInvite = (index: number) => {
    updateWizard('coordinatorInvites', wizard.coordinatorInvites.filter((_, i) => i !== index));
  };

  // Validation before Publishing
  const validateWizard = () => {
    const errors: string[] = [];
    if (!wizard.name.trim()) errors.push("Event Name is required.");
    if (!wizard.description.trim()) errors.push("Event Description is required.");
    if (!wizard.startDate) errors.push("Start Date is required.");
    if (!wizard.endDate) errors.push("End Date is required.");
    if (new Date(wizard.startDate) >= new Date(wizard.endDate)) {
      errors.push("End Date must be after Start Date.");
    }
    if (!wizard.category) errors.push("Event Category is required.");
    return errors;
  };

  const handlePublish = async () => {
    if (!user) {
      toast.error("You must be logged in to create an event");
      return;
    }

    const errors = validateWizard();
    if (errors.length > 0) {
      toast.error(errors[0]);
      return;
    }

    setIsPublishing(true);
    try {
      // 1. Create Event Record in Firestore
      const createdEvent = await db.createEvent(
        user.id,
        wizard.name,
        wizard.description,
        wizard.startDate,
        wizard.endDate,
        wizard.imageUrl || `https://picsum.photos/seed/${encodeURIComponent(wizard.name)}/1200/600`,
        wizard.category,
        wizard.tags.split(',').map(t => t.trim()).filter(Boolean),
        wizard.venueAddress || wizard.venueName || 'Online',
        parseFloat(wizard.lat) || undefined,
        parseFloat(wizard.lng) || undefined,
        wizard.organizationId || undefined,
        'Upcoming',
        {
          shortName: wizard.shortName,
          bannerUrl: wizard.bannerUrl,
          logoUrl: wizard.logoUrl,
          eventTypes: wizard.eventTypes,
          visibility: wizard.visibility,
          slug: wizard.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
          
          venue: {
            name: wizard.venueName,
            address: wizard.venueAddress,
            city: wizard.venueCity,
            state: wizard.venueState,
            country: wizard.venueCountry,
            postalCode: wizard.venuePostalCode,
            mapsUrl: wizard.venueMapsUrl,
            lat: parseFloat(wizard.lat) || undefined,
            lng: parseFloat(wizard.lng) || undefined,
            onlineMeetingUrl: wizard.onlineMeetingUrl,
            accommodationProvided: wizard.accommodationProvided,
            accommodationCost: wizard.accommodationCost,
            accommodationContactPerson: wizard.accommodationContactPerson,
            accommodationPhone: wizard.accommodationPhone,
            accommodationEmail: wizard.accommodationEmail
          },

          registrationConfig: {
            regType: wizard.regType,
            status: wizard.regStatus,
            maxRegistrations: wizard.maxRegistrations,
            registrationOpens: wizard.registrationOpens,
            registrationCloses: wizard.registrationCloses,
            approvalRequired: wizard.approvalRequired,
            waitlistEnabled: wizard.waitlistEnabled,
            minTeamSize: wizard.minTeamSize,
            maxTeamSize: wizard.maxTeamSize,
            allowTeamEdits: wizard.allowTeamEdits,
            allowLateJoining: wizard.allowLateJoining,
            allowTeamMerge: wizard.allowTeamMerge,
            teamLeaderPermissions: wizard.teamLeaderPermissions
          },

          feesConfig: {
            mode: wizard.feeMode,
            currency: wizard.currency,
            soloFee: wizard.soloFee,
            groupFee: wizard.groupFee,
            taxPercent: wizard.taxPercent,
            convenienceFee: wizard.convenienceFee,
            couponSupport: wizard.couponSupport,
            paymentMethods: wizard.paymentMethods
          },

          referralConfig: {
            enabled: wizard.referralsEnabled,
            rewardType: wizard.referralRewardType,
            tiers: wizard.referralTiers,
            maxReferralsPerUser: wizard.maxReferralsPerUser
          },

          missionSettings: {
            allowedTypes: wizard.missionAllowedTypes,
            maxMissions: wizard.missionMaxCount,
            tokenPool: wizard.missionTokenPool,
            visibility: wizard.missionVisibility,
            unlockStrategy: wizard.missionUnlockStrategy
          },

          rewardSettings: {
            allowedCategories: wizard.rewardCategories,
            inventoryEnabled: wizard.rewardInventoryEnabled,
            tokenEconomyEnabled: wizard.rewardTokenEconomyEnabled,
            perUserLimit: wizard.rewardPerUserLimit
          },

          socialsConfig: {
            supportEmail: wizard.supportEmail,
            supportPhone: wizard.supportPhone,
            website: wizard.website,
            discordUrl: wizard.discordUrl,
            instagramUrl: wizard.instagramUrl,
            linkedinUrl: wizard.linkedinUrl,
            twitterUrl: wizard.twitterUrl,
            youtubeUrl: wizard.youtubeUrl,
            announcementPreferences: wizard.announcementPreferences
          },

          // Legacy backward compatibility fields
          isPaid: wizard.feeMode !== 'Free',
          soloPrice: wizard.soloFee,
          teamPrice: wizard.groupFee,
          currency: wizard.currency,
          maxSeats: wizard.maxRegistrations,
          minTeamSize: wizard.minTeamSize,
          maxTeamSize: wizard.maxTeamSize,
          registrationDeadline: wizard.registrationCloses,
          registrationApprovalRequired: wizard.approvalRequired,
          enableReferrals: wizard.referralsEnabled
        }
      );

      // 2. Save Timeline Items to Firestore
      for (const item of wizard.timelineItems) {
        await db.createTimelineItem(
          createdEvent.id,
          item.category,
          item.title,
          item.description,
          item.location || wizard.venueName || 'Main Stage',
          `${item.date || wizard.startDate.split('T')[0]}T${item.startTime}:00.000Z`,
          `${item.date || wizard.startDate.split('T')[0]}T${item.endTime}:00.000Z`
        );
      }

      // 3. Send Coordinator Invitations
      for (const coord of wizard.coordinatorInvites) {
        try {
          await db.inviteCoordinator(createdEvent.id, coord.email, coord.permissions, user.id);
        } catch (coordErr) {
          console.warn(`Could not send invite to ${coord.email}:`, coordErr);
        }
      }

      // Clear draft
      localStorage.removeItem('nomad_event_wizard_draft');
      toast.success("Event published successfully! Redirecting to Event Operations Hub...");
      navigate(`/event/${createdEvent.id}/manage`);
    } catch (err: any) {
      toast.error(err.message || "Failed to publish event.");
    } finally {
      setIsPublishing(false);
    }
  };

  const validationErrors = validateWizard();
  const isPublishable = validationErrors.length === 0;

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#2A2A2A] pb-6">
        <div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-white font-sans tracking-tight">Create Your Event</h1>
          <p className="text-sm text-zinc-400 mt-1">Configure all operational settings, venue, timeline, fees & coordinators before publishing.</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {isSaving ? (
            <span className="text-xs text-zinc-500 flex items-center gap-1.5 font-mono mr-2">
              <Loader2 size={12} className="animate-spin text-[#c9ff00]" /> Autosaving draft...
            </span>
          ) : (
            <span className="text-xs text-zinc-400 font-mono flex items-center gap-1.5 mr-2">
              <Check size={12} className="text-[#c9ff00]" /> Draft saved
            </span>
          )}

          <Button 
            variant="ghost" 
            onClick={() => {
              if (confirm("Reset wizard and clear saved draft?")) {
                localStorage.removeItem('nomad_event_wizard_draft');
                setWizard(DEFAULT_WIZARD_STATE);
                setCurrentStep(1);
                toast.success("Draft cleared");
              }
            }}
            className="text-xs text-zinc-400 hover:text-white"
          >
            Reset Draft
          </Button>

          <div className="relative group">
            <Button
              onClick={handlePublish}
              disabled={!isPublishable || isPublishing}
              className={`font-bold px-6 py-2.5 rounded-xl text-xs flex items-center gap-2 transition-all shadow-lg ${
                isPublishable && !isPublishing
                  ? 'bg-[#c9ff00] hover:bg-[#b8e600] text-black shadow-[#c9ff00]/10 cursor-pointer'
                  : 'bg-[#1E1E1E] text-zinc-500 border border-[#2A2A2A] cursor-not-allowed opacity-60'
              }`}
            >
              {isPublishing ? <Loader2 className="animate-spin" size={16} /> : <Sparkles size={16} />}
              Publish Event Now
            </Button>
            {!isPublishable && (
              <div className="absolute right-0 top-full mt-2 w-64 p-3 bg-[#181818] border border-[#2A2A2A] rounded-xl text-[11px] text-zinc-400 shadow-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                <span className="text-amber-400 font-bold block mb-1">Required to publish:</span>
                <ul className="list-disc pl-4 space-y-0.5 text-zinc-300">
                  {validationErrors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Grid: Vertical Timeline Stepper (Left) + Form Step Content (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Vertical Timeline Stepper (Desktop) & Mobile Bar */}
        <div className="lg:col-span-4 xl:col-span-3 space-y-4 lg:sticky lg:top-24">
          {/* Desktop Vertical Timeline */}
          <div className="hidden lg:block bg-[#131313] border border-[#2A2A2A] rounded-2xl p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#2A2A2A]">
              <span className="text-xs font-bold uppercase tracking-wider text-[#c9ff00] font-mono flex items-center gap-2">
                <Layers size={14} /> Setup Timeline
              </span>
              <span className="text-[10px] font-mono text-zinc-500">
                {currentStep} / {WIZARD_STEPS.length}
              </span>
            </div>

            <div className="space-y-1 relative">
              {WIZARD_STEPS.map((step, idx) => {
                const Icon = step.icon;
                const isActive = currentStep === step.id;
                const isCompleted = currentStep > step.id;
                const isLast = idx === WIZARD_STEPS.length - 1;

                return (
                  <div key={step.id} className="relative flex items-start">
                    {!isLast && (
                      <div 
                        className={`absolute left-4 top-8 bottom-0 w-0.5 -ml-px transition-colors ${
                          isCompleted ? 'bg-[#c9ff00]/40' : 'bg-[#2A2A2A]'
                        }`} 
                      />
                    )}

                    <button
                      onClick={() => setCurrentStep(step.id)}
                      className={`w-full text-left flex items-center gap-3 p-2.5 rounded-xl transition-all relative z-10 ${
                        isActive 
                          ? 'bg-[#c9ff00]/10 border border-[#c9ff00]/40 text-white font-bold shadow-sm' 
                          : isCompleted 
                          ? 'hover:bg-[#1A1A1A] text-zinc-300' 
                          : 'hover:bg-[#1A1A1A] text-zinc-500'
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold transition-all ${
                        isActive 
                          ? 'bg-[#c9ff00] text-black shadow-md shadow-[#c9ff00]/20' 
                          : isCompleted 
                          ? 'bg-[#c9ff00]/20 text-[#c9ff00] border border-[#c9ff00]/40' 
                          : 'bg-[#1A1A1A] text-zinc-500 border border-[#2A2A2A]'
                      }`}>
                        {isCompleted ? <Check size={14} className="text-[#c9ff00]" /> : <Icon size={14} />}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between">
                          <span className={`text-xs block truncate ${isActive ? 'text-white font-bold' : isCompleted ? 'text-zinc-200 font-medium' : 'text-zinc-400'}`}>
                            {step.id}. {step.title}
                          </span>
                          {isActive && <span className="w-1.5 h-1.5 rounded-full bg-[#c9ff00] animate-pulse shrink-0 ml-1" />}
                        </div>
                        <span className="text-[10px] text-zinc-500 block truncate font-mono">{step.description}</span>
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Mobile Horizontal Stepper */}
          <div className="lg:hidden overflow-x-auto pb-2 scrollbar-none border-b border-[#2A2A2A]">
            <div className="flex items-center gap-2 min-w-max">
              {WIZARD_STEPS.map((step) => {
                const Icon = step.icon;
                const isActive = currentStep === step.id;
                const isCompleted = currentStep > step.id;
                return (
                  <button
                    key={step.id}
                    onClick={() => setCurrentStep(step.id)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-mono transition-all border ${
                      isActive 
                        ? 'bg-[#c9ff00] text-black font-bold border-[#c9ff00]' 
                        : isCompleted 
                        ? 'bg-[#1A1A1A] text-zinc-300 border-[#2A2A2A]' 
                        : 'bg-[#131313] text-zinc-500 border-[#2A2A2A]'
                    }`}
                  >
                    <Icon size={13} className={isActive ? 'text-black' : isCompleted ? 'text-[#c9ff00]' : 'text-zinc-500'} />
                    <span>{step.id}. {step.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Form Step Content Container */}
        <div className="lg:col-span-8 xl:col-span-9 bg-[#131313] border border-[#2A2A2A] rounded-2xl p-6 md:p-8 space-y-6 shadow-xl">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 15 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -15 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
            {/* STEP 1: Basic Information */}
            {currentStep === 1 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <FileText className="text-[#c9ff00]" size={20} />
                    Step 1: Basic Information
                  </h2>
                  <p className="text-xs text-zinc-400 mt-1">Core branding and discoverability information for your event.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-1.5 md:col-span-2">
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Event Name *</label>
                    <input 
                      type="text" 
                      value={wizard.name}
                      onChange={(e) => updateWizard('name', e.target.value)}
                      placeholder="e.g. NOMAD Global AI Hackathon 2026"
                      className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Short Name / Abbreviation</label>
                    <input 
                      type="text" 
                      value={wizard.shortName}
                      onChange={(e) => updateWizard('shortName', e.target.value)}
                      placeholder="e.g. NOMAD-AI-26"
                      className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Organization Host</label>
                    <select
                      value={wizard.organizationId}
                      onChange={(e) => updateWizard('organizationId', e.target.value)}
                      className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                    >
                      <option value="">Personal (Independent Host)</option>
                      {organizations.map(org => (
                        <option key={org.id} value={org.id}>{org.name} ({org.type})</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5 md:col-span-2">
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Description *</label>
                    <textarea 
                      value={wizard.description}
                      onChange={(e) => updateWizard('description', e.target.value)}
                      rows={4}
                      placeholder="Describe what attendees can expect, tracks, schedule highlights, and key details..."
                      className="w-full p-4 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                    />
                  </div>

                  {/* Covers & Media */}
                  <div className="space-y-2 md:col-span-2 border-t border-[#2A2A2A] pt-5">
                    <label className="block text-xs font-bold text-zinc-300 uppercase tracking-wider">Media Assets & Branding</label>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {/* Cover Image */}
                      <div className="space-y-2">
                        <span className="text-[11px] text-zinc-400 block font-mono">Cover Image URL</span>
                        <input 
                          type="text" 
                          value={wizard.imageUrl} 
                          onChange={(e) => updateWizard('imageUrl', e.target.value)} 
                          placeholder="https://..."
                          className="w-full px-3 h-9 bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg text-xs text-white"
                        />
                        <label className="cursor-pointer block text-center py-2 bg-[#1A1A1A] hover:bg-[#252525] border border-[#2A2A2A] rounded-lg text-xs text-zinc-300 font-medium">
                          Upload Cover File
                          <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && handleImageUpload('imageUrl', e.target.files[0])} className="hidden" />
                        </label>
                      </div>

                      {/* Banner Image */}
                      <div className="space-y-2">
                        <span className="text-[11px] text-zinc-400 block font-mono">Banner URL</span>
                        <input 
                          type="text" 
                          value={wizard.bannerUrl} 
                          onChange={(e) => updateWizard('bannerUrl', e.target.value)} 
                          placeholder="https://..."
                          className="w-full px-3 h-9 bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg text-xs text-white"
                        />
                        <label className="cursor-pointer block text-center py-2 bg-[#1A1A1A] hover:bg-[#252525] border border-[#2A2A2A] rounded-lg text-xs text-zinc-300 font-medium">
                          Upload Banner File
                          <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && handleImageUpload('bannerUrl', e.target.files[0])} className="hidden" />
                        </label>
                      </div>

                      {/* Logo URL */}
                      <div className="space-y-2">
                        <span className="text-[11px] text-zinc-400 block font-mono">Logo URL</span>
                        <input 
                          type="text" 
                          value={wizard.logoUrl} 
                          onChange={(e) => updateWizard('logoUrl', e.target.value)} 
                          placeholder="https://..."
                          className="w-full px-3 h-9 bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg text-xs text-white"
                        />
                        <label className="cursor-pointer block text-center py-2 bg-[#1A1A1A] hover:bg-[#252525] border border-[#2A2A2A] rounded-lg text-xs text-zinc-300 font-medium">
                          Upload Logo File
                          <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && handleImageUpload('logoUrl', e.target.files[0])} className="hidden" />
                        </label>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Primary Category</label>
                    <select
                      value={wizard.category}
                      onChange={(e) => updateWizard('category', e.target.value)}
                      className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                    >
                      {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Subcategory</label>
                    <input 
                      type="text" 
                      value={wizard.subcategory} 
                      onChange={(e) => updateWizard('subcategory', e.target.value)}
                      placeholder="e.g. Generative AI, Robotics"
                      className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Tags (comma separated)</label>
                    <input 
                      type="text" 
                      value={wizard.tags} 
                      onChange={(e) => updateWizard('tags', e.target.value)}
                      placeholder="ai, python, hackathon"
                      className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Visibility</label>
                    <select
                      value={wizard.visibility}
                      onChange={(e) => updateWizard('visibility', e.target.value as any)}
                      className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                    >
                      <option value="Public">Public (Listed in Discovery)</option>
                      <option value="Private">Private (Unlisted Direct Link)</option>
                      <option value="Invite Only">Invite Only (Passcode Required)</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: Event Classification */}
            {currentStep === 2 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <Layers className="text-[#c9ff00]" size={20} />
                    Step 2: Event Classification
                  </h2>
                  <p className="text-xs text-zinc-400 mt-1">Select all categories that accurately describe your event format.</p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                  {EVENT_CLASSIFICATIONS.map(type => {
                    const selected = wizard.eventTypes.includes(type);
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => {
                          if (selected) {
                            updateWizard('eventTypes', wizard.eventTypes.filter(t => t !== type));
                          } else {
                            updateWizard('eventTypes', [...wizard.eventTypes, type]);
                          }
                        }}
                        className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between ${
                          selected 
                            ? 'bg-[#c9ff00]/10 border-[#c9ff00] text-[#c9ff00] font-bold' 
                            : 'bg-[#1A1A1A] border-[#2A2A2A] text-zinc-300 hover:border-zinc-500'
                        }`}
                      >
                        <span className="text-xs">{type}</span>
                        {selected && <Check size={14} className="text-[#c9ff00]" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 3: Registration Configuration */}
            {currentStep === 3 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <Users className="text-[#c9ff00]" size={20} />
                    Step 3: Registration Configuration
                  </h2>
                  <p className="text-xs text-zinc-400 mt-1">Control entry requirements, team sizes, capacity limits, and approval policies.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Registration Type</label>
                    <select
                      value={wizard.regType}
                      onChange={(e) => updateWizard('regType', e.target.value as any)}
                      className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                    >
                      <option value="Solo">Solo Attendee Only</option>
                      <option value="Group">Team / Group Only</option>
                      <option value="Solo + Group">Solo or Team / Group</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Initial Status</label>
                    <select
                      value={wizard.regStatus}
                      onChange={(e) => updateWizard('regStatus', e.target.value as any)}
                      className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                    >
                      <option value="Open">Open for Registration</option>
                      <option value="Upcoming">Upcoming (Opens Soon)</option>
                      <option value="Waitlist">Waitlist Only</option>
                      <option value="Closed">Closed</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Max Capacity / Seat Limit</label>
                    <input 
                      type="number" 
                      value={wizard.maxRegistrations} 
                      onChange={(e) => updateWizard('maxRegistrations', parseInt(e.target.value) || 0)}
                      className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Approval Required?</label>
                    <select
                      value={wizard.approvalRequired ? 'Yes' : 'No'}
                      onChange={(e) => updateWizard('approvalRequired', e.target.value === 'Yes')}
                      className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                    >
                      <option value="No">Instant Approval</option>
                      <option value="Yes">Manual Approval Required</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Registration Opens Date</label>
                    <input 
                      type="datetime-local" 
                      value={wizard.registrationOpens} 
                      onChange={(e) => updateWizard('registrationOpens', e.target.value)}
                      className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-xs font-mono focus:outline-none focus:border-[#c9ff00]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Registration Closes Date</label>
                    <input 
                      type="datetime-local" 
                      value={wizard.registrationCloses} 
                      onChange={(e) => updateWizard('registrationCloses', e.target.value)}
                      className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-xs font-mono focus:outline-none focus:border-[#c9ff00]"
                    />
                  </div>
                </div>

                {/* Team Configuration Section */}
                {(wizard.regType === 'Group' || wizard.regType === 'Solo + Group') && (
                  <div className="p-5 rounded-xl border border-[#2A2A2A] bg-[#1A1A1A] space-y-4">
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider text-[#c9ff00]">Team / Group Rules</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs text-zinc-400 block mb-1">Min Team Size</label>
                        <input 
                          type="number" 
                          value={wizard.minTeamSize} 
                          onChange={(e) => updateWizard('minTeamSize', parseInt(e.target.value) || 1)}
                          className="w-full px-3 h-10 bg-[#131313] border border-[#2A2A2A] rounded-lg text-white text-sm"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-zinc-400 block mb-1">Max Team Size</label>
                        <input 
                          type="number" 
                          value={wizard.maxTeamSize} 
                          onChange={(e) => updateWizard('maxTeamSize', parseInt(e.target.value) || 1)}
                          className="w-full px-3 h-10 bg-[#131313] border border-[#2A2A2A] rounded-lg text-white text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
                      <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                        <input type="checkbox" checked={wizard.allowTeamEdits} onChange={(e) => updateWizard('allowTeamEdits', e.target.checked)} />
                        Allow Team Edits
                      </label>
                      <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                        <input type="checkbox" checked={wizard.allowLateJoining} onChange={(e) => updateWizard('allowLateJoining', e.target.checked)} />
                        Allow Late Joining
                      </label>
                      <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                        <input type="checkbox" checked={wizard.allowTeamMerge} onChange={(e) => updateWizard('allowTeamMerge', e.target.checked)} />
                        Allow Team Merge
                      </label>
                      <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                        <input type="checkbox" checked={wizard.teamLeaderPermissions} onChange={(e) => updateWizard('teamLeaderPermissions', e.target.checked)} />
                        Leader Rights
                      </label>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* STEP 4: Venue & Accommodation */}
            {currentStep === 4 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <MapPin className="text-[#c9ff00]" size={20} />
                    Step 4: Venue & Accommodation
                  </h2>
                  <p className="text-xs text-zinc-400 mt-1">Specify location, online links, maps coordinates, and accommodation details.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-1.5 md:col-span-2">
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Venue Name</label>
                    <input 
                      type="text" 
                      value={wizard.venueName} 
                      onChange={(e) => updateWizard('venueName', e.target.value)}
                      placeholder="e.g. Innovation Hall, Convention Center"
                      className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                    />
                  </div>

                  <div className="space-y-1.5 md:col-span-2">
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Address</label>
                    <input 
                      type="text" 
                      value={wizard.venueAddress} 
                      onChange={(e) => updateWizard('venueAddress', e.target.value)}
                      placeholder="Street address, building name, floor..."
                      className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">City</label>
                    <input 
                      type="text" 
                      value={wizard.venueCity} 
                      onChange={(e) => updateWizard('venueCity', e.target.value)}
                      className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">State / Province</label>
                    <input 
                      type="text" 
                      value={wizard.venueState} 
                      onChange={(e) => updateWizard('venueState', e.target.value)}
                      className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Country</label>
                    <input 
                      type="text" 
                      value={wizard.venueCountry} 
                      onChange={(e) => updateWizard('venueCountry', e.target.value)}
                      className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Google Maps Link</label>
                    <input 
                      type="text" 
                      value={wizard.venueMapsUrl} 
                      onChange={(e) => updateWizard('venueMapsUrl', e.target.value)}
                      placeholder="https://maps.google.com/..."
                      className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                    />
                  </div>

                  <div className="space-y-1.5 md:col-span-2">
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Online Meeting Link (if Hybrid or Virtual)</label>
                    <input 
                      type="text" 
                      value={wizard.onlineMeetingUrl} 
                      onChange={(e) => updateWizard('onlineMeetingUrl', e.target.value)}
                      placeholder="https://zoom.us/j/... or Google Meet"
                      className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                    />
                  </div>
                </div>

                {/* Accommodation Config */}
                <div className="p-5 rounded-xl border border-[#2A2A2A] bg-[#1A1A1A] space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-white uppercase tracking-wider text-[#c9ff00]">Accommodation Services</h3>
                      <p className="text-xs text-zinc-400">Provide lodging or stay assistance for outstation attendees.</p>
                    </div>
                    <input 
                      type="checkbox" 
                      checked={wizard.accommodationProvided} 
                      onChange={(e) => updateWizard('accommodationProvided', e.target.checked)}
                      className="w-5 h-5 accent-[#c9ff00]"
                    />
                  </div>

                  {wizard.accommodationProvided && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                      <div>
                        <label className="text-xs text-zinc-400 block mb-1">Accommodation Cost ({wizard.currency})</label>
                        <input 
                          type="number" 
                          value={wizard.accommodationCost} 
                          onChange={(e) => updateWizard('accommodationCost', parseFloat(e.target.value) || 0)}
                          className="w-full px-3 h-10 bg-[#131313] border border-[#2A2A2A] rounded-lg text-white text-sm"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-zinc-400 block mb-1">Contact Person Name</label>
                        <input 
                          type="text" 
                          value={wizard.accommodationContactPerson} 
                          onChange={(e) => updateWizard('accommodationContactPerson', e.target.value)}
                          className="w-full px-3 h-10 bg-[#131313] border border-[#2A2A2A] rounded-lg text-white text-sm"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-zinc-400 block mb-1">Contact Phone</label>
                        <input 
                          type="text" 
                          value={wizard.accommodationPhone} 
                          onChange={(e) => updateWizard('accommodationPhone', e.target.value)}
                          className="w-full px-3 h-10 bg-[#131313] border border-[#2A2A2A] rounded-lg text-white text-sm"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-zinc-400 block mb-1">Contact Email</label>
                        <input 
                          type="email" 
                          value={wizard.accommodationEmail} 
                          onChange={(e) => updateWizard('accommodationEmail', e.target.value)}
                          className="w-full px-3 h-10 bg-[#131313] border border-[#2A2A2A] rounded-lg text-white text-sm"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* STEP 5: Timeline Builder */}
            {currentStep === 5 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <Calendar className="text-[#c9ff00]" size={20} />
                    Step 5: Event Timeline Builder
                  </h2>
                  <p className="text-xs text-zinc-400 mt-1">Set overall start and end dates, then add key milestones, workshops, and ceremonies.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Event Start Date & Time *</label>
                    <input 
                      type="datetime-local" 
                      value={wizard.startDate} 
                      onChange={(e) => updateWizard('startDate', e.target.value)}
                      className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-xs font-mono focus:outline-none focus:border-[#c9ff00]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Event End Date & Time *</label>
                    <input 
                      type="datetime-local" 
                      value={wizard.endDate} 
                      onChange={(e) => updateWizard('endDate', e.target.value)}
                      className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-xs font-mono focus:outline-none focus:border-[#c9ff00]"
                    />
                  </div>
                </div>

                {/* Timeline Builder Panel */}
                <div className="p-5 rounded-xl border border-[#2A2A2A] bg-[#1A1A1A] space-y-4">
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider text-[#c9ff00]">Add Schedule Item</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <input 
                      type="text" 
                      placeholder="Title (e.g. Keynote Opening)" 
                      value={newTimeline.title}
                      onChange={(e) => setNewTimeline({ ...newTimeline, title: e.target.value })}
                      className="px-3 h-10 bg-[#131313] border border-[#2A2A2A] rounded-lg text-white text-xs"
                    />
                    <select
                      value={newTimeline.category}
                      onChange={(e) => setNewTimeline({ ...newTimeline, category: e.target.value as TimelineItemType })}
                      className="px-3 h-10 bg-[#131313] border border-[#2A2A2A] rounded-lg text-white text-xs"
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
                      placeholder="Location (e.g. Main Auditorium)" 
                      value={newTimeline.location}
                      onChange={(e) => setNewTimeline({ ...newTimeline, location: e.target.value })}
                      className="px-3 h-10 bg-[#131313] border border-[#2A2A2A] rounded-lg text-xs text-white"
                    />
                    <input 
                      type="date" 
                      value={newTimeline.date}
                      onChange={(e) => setNewTimeline({ ...newTimeline, date: e.target.value })}
                      className="px-3 h-10 bg-[#131313] border border-[#2A2A2A] rounded-lg text-xs text-white font-mono"
                    />
                    <input 
                      type="time" 
                      value={newTimeline.startTime}
                      onChange={(e) => setNewTimeline({ ...newTimeline, startTime: e.target.value })}
                      className="px-3 h-10 bg-[#131313] border border-[#2A2A2A] rounded-lg text-xs text-white font-mono"
                    />
                    <input 
                      type="time" 
                      value={newTimeline.endTime}
                      onChange={(e) => setNewTimeline({ ...newTimeline, endTime: e.target.value })}
                      className="px-3 h-10 bg-[#131313] border border-[#2A2A2A] rounded-lg text-xs text-white font-mono"
                    />
                  </div>
                  <textarea 
                    placeholder="Brief agenda description..." 
                    value={newTimeline.description}
                    onChange={(e) => setNewTimeline({ ...newTimeline, description: e.target.value })}
                    className="w-full p-3 bg-[#131313] border border-[#2A2A2A] rounded-lg text-xs text-white"
                    rows={2}
                  />
                  <Button onClick={addTimelineItem} className="bg-[#c9ff00] text-black font-bold text-xs h-9 px-4 rounded-lg flex items-center gap-1.5">
                    <Plus size={14} /> Add Timeline Entry
                  </Button>
                </div>

                {/* Timeline List */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider block">Configured Schedule Items ({wizard.timelineItems.length})</label>
                  {wizard.timelineItems.length === 0 ? (
                    <p className="text-xs text-zinc-500 font-mono italic">No custom timeline entries added yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {wizard.timelineItems.map((item) => (
                        <div key={item.id} className="p-3 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl flex items-center justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-white">{item.title}</span>
                              <Badge className="bg-[#c9ff00]/10 text-[#c9ff00] border-[#c9ff00]/30 text-[10px]">{item.category}</Badge>
                            </div>
                            <p className="text-[11px] text-zinc-400 mt-0.5">{item.date} | {item.startTime} - {item.endTime} ({item.location || 'Main Stage'})</p>
                          </div>
                          <button onClick={() => removeTimelineItem(item.id)} className="text-red-400 hover:text-red-300 p-1">
                            <Trash2 size={16} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* STEP 6: Registration Fees & Payments */}
            {currentStep === 6 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <DollarSign className="text-[#c9ff00]" size={20} />
                    Step 6: Registration Fees & Payments
                  </h2>
                  <p className="text-xs text-zinc-400 mt-1">Configure paid tickets, taxes, coupons, and accepted payment gateways.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Registration Mode</label>
                    <select
                      value={wizard.feeMode}
                      onChange={(e) => updateWizard('feeMode', e.target.value as any)}
                      className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                    >
                      <option value="Free">Free Ticket</option>
                      <option value="Paid">Paid Ticket</option>
                      <option value="Donation">Pay-What-You-Want / Donation</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Currency</label>
                    <select
                      value={wizard.currency}
                      onChange={(e) => updateWizard('currency', e.target.value)}
                      className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                    >
                      <option value="USD">USD ($)</option>
                      <option value="INR">INR (₹)</option>
                      <option value="EUR">EUR (€)</option>
                      <option value="GBP">GBP (£)</option>
                    </select>
                  </div>

                  {wizard.feeMode !== 'Free' && (
                    <>
                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Solo Attendee Fee</label>
                        <input 
                          type="number" 
                          value={wizard.soloFee} 
                          onChange={(e) => updateWizard('soloFee', parseFloat(e.target.value) || 0)}
                          className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Group / Team Fee</label>
                        <input 
                          type="number" 
                          value={wizard.groupFee} 
                          onChange={(e) => updateWizard('groupFee', parseFloat(e.target.value) || 0)}
                          className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Tax (%)</label>
                        <input 
                          type="number" 
                          value={wizard.taxPercent} 
                          onChange={(e) => updateWizard('taxPercent', parseFloat(e.target.value) || 0)}
                          className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Convenience Fee</label>
                        <input 
                          type="number" 
                          value={wizard.convenienceFee} 
                          onChange={(e) => updateWizard('convenienceFee', parseFloat(e.target.value) || 0)}
                          className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                        />
                      </div>
                    </>
                  )}
                </div>

                {/* Accepted Payment Methods */}
                <div className="p-5 rounded-xl border border-[#2A2A2A] bg-[#1A1A1A] space-y-3">
                  <label className="text-xs font-bold text-white uppercase tracking-wider block text-[#c9ff00]">Supported Payment Gateways</label>
                  <div className="flex flex-wrap gap-3">
                    {['UPI', 'Cards', 'Net Banking', 'Wallet', 'Offline'].map(method => {
                      const active = wizard.paymentMethods.includes(method as any);
                      return (
                        <button
                          key={method}
                          type="button"
                          onClick={() => {
                            if (active) {
                              updateWizard('paymentMethods', wizard.paymentMethods.filter(m => m !== method));
                            } else {
                              updateWizard('paymentMethods', [...wizard.paymentMethods, method]);
                            }
                          }}
                          className={`px-3 py-2 rounded-xl text-xs font-mono border transition-all ${
                            active ? 'bg-[#c9ff00]/20 border-[#c9ff00] text-[#c9ff00] font-bold' : 'bg-[#131313] border-[#2A2A2A] text-zinc-400'
                          }`}
                        >
                          {method}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 7: Referrals */}
            {currentStep === 7 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <Share2 className="text-[#c9ff00]" size={20} />
                    Step 7: Viral Referrals Engine
                  </h2>
                  <p className="text-xs text-zinc-400 mt-1">Incentivize participants to invite peers with custom referral reward tiers.</p>
                </div>

                <div className="flex items-center justify-between p-4 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl">
                  <div>
                    <span className="text-sm font-bold text-white block">Enable Peer Referral System</span>
                    <span className="text-xs text-zinc-400">Generate unique codes and reward advocates.</span>
                  </div>
                  <input 
                    type="checkbox" 
                    checked={wizard.referralsEnabled} 
                    onChange={(e) => updateWizard('referralsEnabled', e.target.checked)}
                    className="w-5 h-5 accent-[#c9ff00]"
                  />
                </div>

                {wizard.referralsEnabled && (
                  <div className="space-y-5">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs text-zinc-400 block mb-1">Referral Reward Type</label>
                        <select
                          value={wizard.referralRewardType}
                          onChange={(e) => updateWizard('referralRewardType', e.target.value as any)}
                          className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm"
                        >
                          <option value="Tokens">Token Bonus</option>
                          <option value="Discount">Ticket Discount</option>
                          <option value="Merch">Physical Merch</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-xs text-zinc-400 block mb-1">Max Referrals Per User</label>
                        <input 
                          type="number" 
                          value={wizard.maxReferralsPerUser} 
                          onChange={(e) => updateWizard('maxReferralsPerUser', parseInt(e.target.value) || 0)}
                          className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm"
                        />
                      </div>
                    </div>

                    {/* Tier Builder */}
                    <div className="p-5 rounded-xl border border-[#2A2A2A] bg-[#1A1A1A] space-y-4">
                      <h3 className="text-sm font-bold text-white uppercase tracking-wider text-[#c9ff00]">Add Reward Tier</h3>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <input 
                          type="number" 
                          placeholder="Min Referrals (e.g. 5)" 
                          value={newTier.minReferrals}
                          onChange={(e) => setNewTier({ ...newTier, minReferrals: parseInt(e.target.value) || 1 })}
                          className="px-3 h-10 bg-[#131313] border border-[#2A2A2A] rounded-lg text-xs text-white"
                        />
                        <input 
                          type="text" 
                          placeholder="Reward Name (e.g. VIP Pass)" 
                          value={newTier.rewardName}
                          onChange={(e) => setNewTier({ ...newTier, rewardName: e.target.value })}
                          className="px-3 h-10 bg-[#131313] border border-[#2A2A2A] rounded-lg text-xs text-white"
                        />
                        <input 
                          type="number" 
                          placeholder="Bonus Tokens" 
                          value={newTier.bonusTokens}
                          onChange={(e) => setNewTier({ ...newTier, bonusTokens: parseInt(e.target.value) || 0 })}
                          className="px-3 h-10 bg-[#131313] border border-[#2A2A2A] rounded-lg text-xs text-white"
                        />
                      </div>
                      <Button onClick={addReferralTier} className="bg-[#c9ff00] text-black font-bold text-xs h-9 px-4 rounded-lg flex items-center gap-1.5">
                        <Plus size={14} /> Add Tier
                      </Button>
                    </div>

                    {/* Configured Tiers List */}
                    <div className="space-y-2">
                      {wizard.referralTiers.map((tier, idx) => (
                        <div key={idx} className="p-3 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl flex items-center justify-between">
                          <div>
                            <span className="text-xs font-bold text-white">{tier.minReferrals} Referrals = {tier.rewardName}</span>
                            <span className="text-xs text-[#c9ff00] block font-mono">+{tier.bonusTokens} Bonus Tokens</span>
                          </div>
                          <button onClick={() => removeReferralTier(idx)} className="text-red-400 p-1">
                            <Trash2 size={16} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* STEP 8: Coordinators */}
            {currentStep === 8 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <Shield className="text-[#c9ff00]" size={20} />
                    Step 8: Event Coordinators & Permissions
                  </h2>
                  <p className="text-xs text-zinc-400 mt-1">Invite team members and grant granular management privileges.</p>
                </div>

                <div className="p-5 rounded-xl border border-[#2A2A2A] bg-[#1A1A1A] space-y-4">
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider text-[#c9ff00]">Invite Coordinator</h3>
                  <input 
                    type="email" 
                    placeholder="Enter user email (e.g. coordinator@nomad.com)" 
                    value={coordEmailInput}
                    onChange={(e) => setCoordEmailInput(e.target.value)}
                    className="w-full px-4 h-11 bg-[#131313] border border-[#2A2A2A] rounded-xl text-white text-sm"
                  />

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
                    {Object.entries(coordPermsInput).map(([permKey, val]) => (
                      <label key={permKey} className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer capitalize">
                        <input 
                          type="checkbox" 
                          checked={val} 
                          onChange={(e) => setCoordPermsInput({ ...coordPermsInput, [permKey]: e.target.checked })} 
                        />
                        {permKey.replace(/([A-Z])/g, ' $1')}
                      </label>
                    ))}
                  </div>

                  <Button onClick={addCoordinatorInvite} className="bg-[#c9ff00] text-black font-bold text-xs h-9 px-4 rounded-lg flex items-center gap-1.5">
                    <Plus size={14} /> Add Coordinator Invite
                  </Button>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider block">Invited Coordinators ({wizard.coordinatorInvites.length})</label>
                  {wizard.coordinatorInvites.map((c, idx) => (
                    <div key={idx} className="p-3 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl flex items-center justify-between">
                      <div>
                        <span className="text-xs font-bold text-white">{c.email}</span>
                        <p className="text-[10px] text-zinc-400 font-mono">
                          Permissions: {Object.keys(c.permissions).filter(k => (c.permissions as any)[k]).join(', ')}
                        </p>
                      </div>
                      <button onClick={() => removeCoordinatorInvite(idx)} className="text-red-400 p-1">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* STEP 9: Mission Foundation */}
            {currentStep === 9 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <Award className="text-[#c9ff00]" size={20} />
                    Step 9: Mission Foundation Settings
                  </h2>
                  <p className="text-xs text-zinc-400 mt-1">Configure mission defaults, token budget, and unlock policies.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Total Event Token Pool</label>
                    <input 
                      type="number" 
                      value={wizard.missionTokenPool} 
                      onChange={(e) => updateWizard('missionTokenPool', parseInt(e.target.value) || 0)}
                      className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Mission Unlock Strategy</label>
                    <select
                      value={wizard.missionUnlockStrategy}
                      onChange={(e) => updateWizard('missionUnlockStrategy', e.target.value as any)}
                      className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm"
                    >
                      <option value="All At Once">All At Once</option>
                      <option value="Sequential">Sequential Progress</option>
                      <option value="Timed Release">Timed Release</option>
                    </select>
                  </div>
                </div>

                <div className="p-5 rounded-xl border border-[#2A2A2A] bg-[#1A1A1A] space-y-3">
                  <label className="text-xs font-bold text-white uppercase tracking-wider block text-[#c9ff00]">Allowed Mission Verification Types</label>
                  <div className="flex flex-wrap gap-3">
                    {['Solo', 'Group', 'QR', 'Photo', 'Manual Verification', 'Coordinator Verification'].map(type => {
                      const active = wizard.missionAllowedTypes.includes(type as any);
                      return (
                        <button
                          key={type}
                          type="button"
                          onClick={() => {
                            if (active) {
                              updateWizard('missionAllowedTypes', wizard.missionAllowedTypes.filter(t => t !== type));
                            } else {
                              updateWizard('missionAllowedTypes', [...wizard.missionAllowedTypes, type]);
                            }
                          }}
                          className={`px-3 py-2 rounded-xl text-xs font-mono border transition-all ${
                            active ? 'bg-[#c9ff00]/20 border-[#c9ff00] text-[#c9ff00] font-bold' : 'bg-[#131313] border-[#2A2A2A] text-zinc-400'
                          }`}
                        >
                          {type}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 10: Reward Foundation */}
            {currentStep === 10 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <Sparkles className="text-[#c9ff00]" size={20} />
                    Step 10: Reward Foundation Settings
                  </h2>
                  <p className="text-xs text-zinc-400 mt-1">Setup token economy, inventory rules, and reward limits.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Per-User Redemption Limit</label>
                    <input 
                      type="number" 
                      value={wizard.rewardPerUserLimit} 
                      onChange={(e) => updateWizard('rewardPerUserLimit', parseInt(e.target.value) || 1)}
                      className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Token Economy</label>
                    <select
                      value={wizard.rewardTokenEconomyEnabled ? 'Enabled' : 'Disabled'}
                      onChange={(e) => updateWizard('rewardTokenEconomyEnabled', e.target.value === 'Enabled')}
                      className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm"
                    >
                      <option value="Enabled">Enabled (Earn Tokens for Rewards)</option>
                      <option value="Disabled">Disabled (Direct Redemptions)</option>
                    </select>
                  </div>
                </div>

                <div className="p-5 rounded-xl border border-[#2A2A2A] bg-[#1A1A1A] space-y-3">
                  <label className="text-xs font-bold text-white uppercase tracking-wider block text-[#c9ff00]">Supported Reward Categories</label>
                  <div className="flex flex-wrap gap-3">
                    {['Merchandise', 'Food', 'Experience', 'Coupons', 'Digital'].map(cat => {
                      const active = wizard.rewardCategories.includes(cat as any);
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => {
                            if (active) {
                              updateWizard('rewardCategories', wizard.rewardCategories.filter(c => c !== cat));
                            } else {
                              updateWizard('rewardCategories', [...wizard.rewardCategories, cat]);
                            }
                          }}
                          className={`px-3 py-2 rounded-xl text-xs font-mono border transition-all ${
                            active ? 'bg-[#c9ff00]/20 border-[#c9ff00] text-[#c9ff00] font-bold' : 'bg-[#131313] border-[#2A2A2A] text-zinc-400'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 11: Communication & Socials */}
            {currentStep === 11 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <Globe className="text-[#c9ff00]" size={20} />
                    Step 11: Support & Social Media Links
                  </h2>
                  <p className="text-xs text-zinc-400 mt-1">Provide attendee help channels and official event social links.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Support Email</label>
                    <input 
                      type="email" 
                      value={wizard.supportEmail} 
                      onChange={(e) => updateWizard('supportEmail', e.target.value)}
                      placeholder="support@event.com"
                      className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Website URL</label>
                    <input 
                      type="text" 
                      value={wizard.website} 
                      onChange={(e) => updateWizard('website', e.target.value)}
                      placeholder="https://..."
                      className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Discord Community Link</label>
                    <input 
                      type="text" 
                      value={wizard.discordUrl} 
                      onChange={(e) => updateWizard('discordUrl', e.target.value)}
                      placeholder="https://discord.gg/..."
                      className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider">X / Twitter Handle or Link</label>
                    <input 
                      type="text" 
                      value={wizard.twitterUrl} 
                      onChange={(e) => updateWizard('twitterUrl', e.target.value)}
                      placeholder="https://x.com/..."
                      className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 12: Review & Publish */}
            {currentStep === 12 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <CheckCircle className="text-[#c9ff00]" size={20} />
                    Step 12: Pre-Publish Audit & Review
                  </h2>
                  <p className="text-xs text-zinc-400 mt-1">Review all configured parameters before persisting your event to the database.</p>
                </div>

                {/* Audit Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-zinc-300">Basic Information</span>
                      {wizard.name ? <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/30">Complete</Badge> : <Badge className="bg-red-500/10 text-red-400 border-red-500/30">Incomplete</Badge>}
                    </div>
                    <p className="text-xs text-white font-bold">{wizard.name || 'Untitled Event'}</p>
                    <p className="text-[11px] text-zinc-400">{wizard.category} • Visibility: {wizard.visibility}</p>
                  </div>

                  <div className="p-4 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-zinc-300">Registration & Capacity</span>
                      <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/30">Configured</Badge>
                    </div>
                    <p className="text-xs text-white font-bold">{wizard.regType} • Max {wizard.maxRegistrations} Attendees</p>
                    <p className="text-[11px] text-zinc-400">Approval Required: {wizard.approvalRequired ? 'Yes' : 'No'}</p>
                  </div>

                  <div className="p-4 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-zinc-300">Venue & Location</span>
                      <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/30">Set</Badge>
                    </div>
                    <p className="text-xs text-white font-bold">{wizard.venueName || 'To Be Announced'}</p>
                    <p className="text-[11px] text-zinc-400">{wizard.venueAddress || 'Online / Remote'}</p>
                  </div>

                  <div className="p-4 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-zinc-300">Fees & Payment</span>
                      <Badge className="bg-[#c9ff00]/10 text-[#c9ff00] border-[#c9ff00]/30">{wizard.feeMode}</Badge>
                    </div>
                    <p className="text-xs text-white font-bold">Solo: {wizard.soloFee} {wizard.currency} | Team: {wizard.groupFee} {wizard.currency}</p>
                    <p className="text-[11px] text-zinc-400">Gateways: {wizard.paymentMethods.join(', ')}</p>
                  </div>
                </div>

                <div className="p-6 bg-[#1A1A1A] border border-[#c9ff00]/30 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4">
                  <div>
                    <h3 className="text-base font-bold text-white flex items-center gap-2">
                      <Sparkles className="text-[#c9ff00]" size={18} />
                      Ready to Publish Event
                    </h3>
                    <p className="text-xs text-zinc-400 mt-1">Publishing will generate your event landing page and initialize the Operations Center.</p>
                    {!isPublishable && (
                      <p className="text-xs text-amber-400 font-mono mt-2 flex items-center gap-1">
                        <AlertCircle size={14} /> Please fill required fields: {validationErrors.join(', ')}
                      </p>
                    )}
                  </div>
                  <Button
                    onClick={handlePublish}
                    disabled={!isPublishable || isPublishing}
                    className={`font-extrabold px-8 py-3 rounded-xl text-sm shadow-xl shrink-0 flex items-center gap-2 transition-all ${
                      isPublishable && !isPublishing
                        ? 'bg-[#c9ff00] hover:bg-[#b8e600] text-black shadow-[#c9ff00]/10 cursor-pointer'
                        : 'bg-[#1E1E1E] text-zinc-500 border border-[#2A2A2A] cursor-not-allowed opacity-60'
                    }`}
                  >
                    {isPublishing ? <Loader2 className="animate-spin" size={18} /> : <CheckCircle size={18} />}
                    Publish Event Now
                  </Button>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Wizard Controls Footer */}
        <div className="flex items-center justify-between border-t border-[#2A2A2A] pt-6 mt-8">
          <Button
            disabled={currentStep === 1}
            onClick={() => setCurrentStep(prev => Math.max(1, prev - 1))}
            variant="ghost"
            className="text-xs text-zinc-400 hover:text-white flex items-center gap-1.5"
          >
            <ArrowLeft size={16} /> Previous
          </Button>

          <span className="text-xs font-mono text-zinc-500">
            Step {currentStep} of {WIZARD_STEPS.length}
          </span>

          <Button
            disabled={currentStep === WIZARD_STEPS.length}
            onClick={() => setCurrentStep(prev => Math.min(WIZARD_STEPS.length, prev + 1))}
            className="bg-[#1A1A1A] hover:bg-[#252525] border border-[#2A2A2A] text-white text-xs font-medium px-5 py-2.5 rounded-xl flex items-center gap-1.5"
          >
            Next Step <ArrowRight size={16} />
          </Button>
        </div>
      </div>
    </div>
  </div>
);
}
