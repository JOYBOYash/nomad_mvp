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
  Check, Loader2, Info, Building2, Ticket, Share, X, Clock
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { Event, EventStatus, Organization, TimelineItemType } from '../types';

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

const CATEGORY_SUBCATEGORIES: Record<string, string[]> = {
  'Technology': ['Hackathon & Coding', 'Software & Dev', 'Artificial Intelligence', 'Web3 & Blockchain', 'Cybersecurity', 'Cloud & DevOps'],
  'Developer': ['Frontend & UI', 'Backend & APIs', 'Open Source', 'Mobile Apps', 'DevOps & Infra'],
  'Gaming': ['Esports Tournament', 'Game Dev Showcase', 'LAN Party', 'Casual Gaming', 'VR / AR'],
  'AI & ML': ['LLMs & Generative AI', 'Data Science', 'Computer Vision', 'Robotics', 'Prompt Engineering'],
  'Web3': ['DeFi & NFTs', 'DAOs & Governance', 'Smart Contracts', 'Zero Knowledge', 'Crypto Meetup'],
  'Music': ['Live Concert', 'DJ Night', 'Battle of the Bands', 'Jam Session', 'Music Workshop'],
  'Arts & Culture': ['Exhibition', 'Theatre & Drama', 'Film Screening', 'Photography', 'Dance & Performance'],
  'Sports & Fitness': ['Marathon & Run', 'Cricket / Football', 'Chess & Board Games', 'Fitness Workshop', 'Yoga & Wellness'],
  'Business & Startup': ['Pitch Competition', 'Networking Mixer', 'Founder Roundtable', 'Investor Pitch', 'Product Launch'],
  'Design': ['UI/UX Designathon', 'Graphic Design', '3D Modeling', 'Branding Workshop', 'Portfolio Review'],
  'Education': ['Lecture & Seminar', 'Study Group', 'Skill Bootcamp', 'Research Conference', 'Career Guidance'],
  'Social & Networking': ['Mixer & Party', 'Alumni Meet', 'Community Gathering', 'Icebreaker Session'],
  'Community': ['Volunteering', 'Charity Event', 'Environmental Drive', 'Local Meetup']
};

const PRESET_TAGS = ['ai', 'coding', 'hackathon', 'community', 'web3', 'design', 'networking', 'workshop', 'esports', 'bootcamp', 'startup', 'tech', 'developer', 'gaming', 'blockchain'];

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
  couponSupport: boolean;
  paymentMethods: ('UPI' | 'Cards' | 'Net Banking' | 'Wallet' | 'Offline')[];

  // Step 7: Referrals
  referralsEnabled: boolean;
  referralRewardType: 'Tokens' | 'Discount' | 'Merch';
  bonusTokensPerReferral: number;
  maxReferralsPerUser: number;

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
  subcategory: 'Hackathon & Coding',
  tags: '',
  visibility: 'Public',

  eventTypes: ['Hackathon', 'In Person'],

  regType: 'Solo + Group',
  regStatus: 'Open',
  maxRegistrations: 250,
  registrationOpens: '',
  registrationCloses: '',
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

  startDate: '',
  endDate: '',
  timelineItems: [],

  feeMode: 'Free',
  currency: 'USD',
  soloFee: 0,
  groupFee: 0,
  couponSupport: false,
  paymentMethods: ['UPI', 'Cards'],

  referralsEnabled: true,
  referralRewardType: 'Tokens',
  bonusTokensPerReferral: 50,
  maxReferralsPerUser: 10,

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
  { id: 1, title: 'Basic Info', icon: FileText },
  { id: 2, title: 'Classification', icon: Layers },
  { id: 3, title: 'Registration', icon: Ticket },
  { id: 4, title: 'Venue', icon: MapPin },
  { id: 5, title: 'Timeline', icon: Calendar },
  { id: 6, title: 'Fees & Pay', icon: DollarSign },
  { id: 7, title: 'Referrals', icon: Share2 },
  { id: 8, title: 'Coordinators', icon: Shield },
  { id: 9, title: 'Missions', icon: Award },
  { id: 10, title: 'Rewards', icon: Sparkles },
  { id: 11, title: 'Socials', icon: Globe },
  { id: 12, title: 'Review & Publish', icon: CheckCircle },
];

const CustomCheckbox: React.FC<{ 
  checked: boolean; 
  onChange: (val: boolean) => void; 
  label: string 
}> = ({ 
  checked, 
  onChange, 
  label 
}) => (
  <label 
    onClick={(e) => {
      e.preventDefault();
      onChange(!checked);
    }}
    className="flex items-center gap-2.5 text-xs text-zinc-300 cursor-pointer select-none group py-1"
  >
    <div 
      className={`w-4 h-4 rounded border transition-all flex items-center justify-center shrink-0 ${
        checked 
          ? 'bg-[#c9ff00] border-[#c9ff00] text-black shadow-sm' 
          : 'bg-[#1A1A1A] border-[#333] group-hover:border-zinc-500'
      }`}
    >
      {checked && <Check size={11} strokeWidth={3} className="text-black" />}
    </div>
    <span className="select-none text-xs text-zinc-300 group-hover:text-white transition-colors">{label}</span>
  </label>
);

const formatReadableDateTime = (isoString: string) => {
  if (!isoString) return '';
  try {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return '';
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return '';
  }
};

const getDateTimeParts = (isoString: string) => {
  if (!isoString) return { date: '', time: '' };
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return { date: '', time: '' };
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return {
      date: `${year}-${month}-${day}`,
      time: `${hours}:${minutes}`
    };
  } catch {
    return { date: '', time: '' };
  }
};

const combineDateTimeParts = (dateStr: string, timeStr: string) => {
  if (!dateStr) return '';
  const time = timeStr || '00:00';
  try {
    const [year, month, day] = dateStr.split('-');
    const [hours, minutes] = time.split(':');
    const d = new Date(Number(year), Number(month) - 1, Number(day), Number(hours), Number(minutes));
    return d.toISOString();
  } catch {
    return '';
  }
};

const DateTimeSelector = ({
  label,
  value,
  onChange,
  required = false,
  actionButton
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  required?: boolean;
  actionButton?: React.ReactNode;
}) => {
  const { date, time } = getDateTimeParts(value);

  const handleDateChange = (newDate: string) => {
    if (!newDate) {
      onChange('');
      return;
    }
    onChange(combineDateTimeParts(newDate, time || '12:00'));
  };

  const handleTimeChange = (newTime: string) => {
    if (!date) {
      const today = new Date().toISOString().slice(0, 10);
      onChange(combineDateTimeParts(today, newTime));
    } else {
      onChange(combineDateTimeParts(date, newTime));
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider select-none">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
        {actionButton}
      </div>
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" size={14} />
          <input 
            type="date"
            value={date}
            onChange={(e) => handleDateChange(e.target.value)}
            className="w-full pl-10 pr-4 h-11 bg-[#141414] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00] font-sans transition-all"
          />
        </div>
        <div className="relative w-36">
          <Clock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" size={14} />
          <input 
            type="time"
            value={time}
            onChange={(e) => handleTimeChange(e.target.value)}
            className="w-full pl-10 pr-4 h-11 bg-[#141414] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00] font-sans transition-all"
          />
        </div>
      </div>
      {value && (
        <p className="text-[11px] text-zinc-400/80 font-mono flex items-center gap-1.5 mt-1.5 pl-1">
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#c9ff00]" />
          {formatReadableDateTime(value)}
        </p>
      )}
    </div>
  );
};

export function CreateEvent() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [currentStep, setCurrentStep] = useState(1);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [wizard, setWizard] = useState<WizardState>(DEFAULT_WIZARD_STATE);

  const validateStep = (stepNum: number): string[] => {
    const errors: string[] = [];
    switch (stepNum) {
      case 1:
        if (!wizard.name.trim()) errors.push("Event Name is required");
        if (!wizard.description.trim()) errors.push("Event Description is required");
        if (!wizard.category) errors.push("Primary Category is required");
        if (!wizard.subcategory) errors.push("Subcategory is required");
        break;
      case 2:
        if (wizard.eventTypes.length === 0) {
          errors.push("Please select at least one Event Classification");
        }
        break;
      case 3:
        if (!wizard.registrationOpens) errors.push("Registration Opens date is required");
        if (!wizard.registrationCloses) errors.push("Registration Deadline is required");
        if (wizard.registrationOpens && wizard.registrationCloses && new Date(wizard.registrationOpens) >= new Date(wizard.registrationCloses)) {
          errors.push("Registration Deadline must be after Registration Opens Date");
        }
        if (wizard.maxRegistrations <= 0) {
          errors.push("Max Capacity / Seat Limit must be a positive number");
        }
        break;
      case 4:
        if (!wizard.venueAddress.trim()) {
          errors.push("Venue Address is required. (If online, specify virtual instructions/URL)");
        }
        break;
      case 5:
        if (!wizard.startDate) errors.push("Event Start Date & Time is required");
        if (!wizard.endDate) errors.push("Event End Date & Time is required");
        if (wizard.startDate && wizard.endDate && new Date(wizard.startDate) >= new Date(wizard.endDate)) {
          errors.push("Event End Date must be after Event Start Date");
        }
        if (wizard.registrationCloses && wizard.startDate && new Date(wizard.registrationCloses) > new Date(wizard.startDate)) {
          errors.push("Registration Deadline cannot be after Event Start Date");
        }
        break;
      case 6:
        if (wizard.feeMode !== 'Free') {
          if (wizard.soloFee <= 0 && wizard.groupFee <= 0) {
            errors.push("Solo Attendee Fee or Group / Team Fee is required for paid events");
          }
        }
        if (wizard.paymentMethods.length === 0) {
          errors.push("Select at least one supported payment gateway");
        }
        break;
      case 7:
        if (wizard.referralsEnabled) {
          if (wizard.bonusTokensPerReferral <= 0) {
            errors.push("Specify referral bonus tokens reward count");
          }
        }
        break;
      case 8:
        break;
      case 9:
        if (wizard.missionAllowedTypes.length === 0) {
          errors.push("Select at least one allowed mission verification type");
        }
        break;
      case 10:
        if (wizard.rewardCategories.length === 0) {
          errors.push("Select at least one supported reward category");
        }
        break;
      case 11:
        if (!wizard.supportEmail.trim()) {
          errors.push("Support Email is required");
        } else if (!wizard.supportEmail.includes('@')) {
          errors.push("A valid Support Email is required");
        }
        break;
      default:
        break;
    }
    return errors;
  };

  const handleStepClick = (stepId: number) => {
    if (stepId <= currentStep) {
      setCurrentStep(stepId);
      return;
    }
    for (let s = currentStep; s < stepId; s++) {
      const stepErrors = validateStep(s);
      if (stepErrors.length > 0) {
        toast.error(`Please complete Step ${s} first: ${stepErrors[0]}`);
        setCurrentStep(s);
        return;
      }
    }
    setCurrentStep(stepId);
  };

  // Local helper states
  const [tagInput, setTagInput] = useState('');
  const [showTagSuggestions, setShowTagSuggestions] = useState(false);

  const [newTimeline, setNewTimeline] = useState({
    title: '',
    description: '',
    location: '',
    date: '',
    startTime: '',
    endTime: '',
    category: 'Session' as TimelineItemType
  });

  const [coordEmailInput, setCoordEmailInput] = useState('');
  const [coordPermsInput, setCoordPermsInput] = useState({
    manageParticipants: true,
    manageMissions: true,
    manageRewards: false,
    manageTimeline: true,
    publishUpdates: true,
    checkInParticipants: true,
    approveRegistrations: false
  });

  // Load organizations
  useEffect(() => {
    async function loadOrgs() {
      if (!user) return;
      try {
        const orgs = await db.getUserOrganizations(user.id);
        setOrganizations(orgs);
      } catch (err) {
        console.error("Failed loading organizations:", err);
      }
    }
    loadOrgs();
  }, [user]);

  // Load saved draft on mount
  useEffect(() => {
    const saved = localStorage.getItem('nomad_event_wizard_draft');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setWizard(prev => ({ ...prev, ...parsed }));
      } catch (e) {
        console.error("Failed restoring draft:", e);
      }
    }
  }, []);

  // Autosave draft on wizard change
  useEffect(() => {
    setIsSaving(true);
    const timer = setTimeout(() => {
      localStorage.setItem('nomad_event_wizard_draft', JSON.stringify(wizard));
      setIsSaving(false);
    }, 600);
    return () => clearTimeout(timer);
  }, [wizard]);

  const updateWizard = <K extends keyof WizardState>(field: K, value: WizardState[K]) => {
    setWizard(prev => ({ ...prev, [field]: value }));
  };

  const handleCategoryChange = (newCat: string) => {
    const subcats = CATEGORY_SUBCATEGORIES[newCat] || ['General'];
    setWizard(prev => ({
      ...prev,
      category: newCat,
      subcategory: subcats[0] || 'General'
    }));
  };

  const addTag = (tagToAdd: string) => {
    const clean = tagToAdd.trim().toLowerCase().replace(/,/g, '');
    if (!clean) return;
    const currentTags = wizard.tags ? wizard.tags.split(',').map(t => t.trim().toLowerCase()).filter(Boolean) : [];
    if (!currentTags.includes(clean)) {
      const updated = [...currentTags, clean].join(', ');
      updateWizard('tags', updated);
    }
    setTagInput('');
    setShowTagSuggestions(false);
  };

  const removeTag = (tagToRemove: string) => {
    const currentTags = wizard.tags ? wizard.tags.split(',').map(t => t.trim().toLowerCase()).filter(Boolean) : [];
    const updated = currentTags.filter(t => t !== tagToRemove).join(', ');
    updateWizard('tags', updated);
  };

  const handleImageUpload = (field: 'imageUrl' | 'bannerUrl' | 'logoUrl', file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        updateWizard(field, e.target.result as string);
        toast.success(`Uploaded ${field.replace('Url', '')} file`);
      }
    };
    reader.readAsDataURL(file);
  };

  const validateWizard = () => {
    const errors: string[] = [];
    if (!wizard.name.trim()) errors.push("Event Name is required");
    if (!wizard.description.trim()) errors.push("Event Description is required");
    if (!wizard.category) errors.push("Category is required");
    if (!wizard.startDate) errors.push("Event Start Date & Time is required");
    if (!wizard.endDate) errors.push("Event End Date & Time is required");
    if (!wizard.registrationOpens) errors.push("Registration Opens Date & Time is required");
    if (!wizard.registrationCloses) errors.push("Registration Deadline is required");

    if (wizard.startDate && wizard.endDate && new Date(wizard.startDate) >= new Date(wizard.endDate)) {
      errors.push("Event End Date must be after Event Start Date");
    }
    if (wizard.registrationOpens && wizard.registrationCloses && new Date(wizard.registrationOpens) >= new Date(wizard.registrationCloses)) {
      errors.push("Registration Deadline must be after Registration Opens Date");
    }
    if (wizard.registrationCloses && wizard.startDate && new Date(wizard.registrationCloses) > new Date(wizard.startDate)) {
      errors.push("Registration Deadline cannot be after Event Start Date");
    }

    return errors;
  };

  const validationErrors = validateWizard();
  const isPublishable = validationErrors.length === 0;

  const handlePublish = async () => {
    if (!user) {
      toast.error("Please login to publish an event.");
      return;
    }

    const errors = validateWizard();
    if (errors.length > 0) {
      toast.error(`Please complete required fields: ${errors[0]}`);
      return;
    }

    setIsPublishing(true);
    try {
      const eventData: Record<string, any> = {
        name: wizard.name,
        shortName: wizard.shortName || wizard.name.substring(0, 15),
        description: wizard.description,
        organizationId: wizard.organizationId || undefined,
        category: wizard.category,
        subcategory: wizard.subcategory,
        tags: wizard.tags ? wizard.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
        visibility: wizard.visibility,
        eventTypes: wizard.eventTypes,

        startDate: wizard.startDate,
        endDate: wizard.endDate,
        timeline: wizard.timelineItems,

        venueName: wizard.venueName,
        venueAddress: wizard.venueAddress,
        venueCity: wizard.venueCity,
        venueState: wizard.venueState,
        venueCountry: wizard.venueCountry,
        venuePostalCode: wizard.venuePostalCode,
        venueMapsUrl: wizard.venueMapsUrl,
        lat: wizard.lat,
        lng: wizard.lng,
        onlineMeetingUrl: wizard.onlineMeetingUrl,
        accommodationProvided: wizard.accommodationProvided,
        accommodationCost: wizard.accommodationCost,
        accommodationContactPerson: wizard.accommodationContactPerson,
        accommodationPhone: wizard.accommodationPhone,
        accommodationEmail: wizard.accommodationEmail,

        feeMode: wizard.feeMode,
        currency: wizard.currency,
        soloFee: wizard.soloFee,
        groupFee: wizard.groupFee,
        taxPercent: 0,
        convenienceFee: 0,
        couponSupport: wizard.couponSupport,
        paymentMethods: wizard.paymentMethods,

        regType: wizard.regType,
        regStatus: wizard.regStatus,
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
        teamLeaderPermissions: wizard.teamLeaderPermissions,

        referralsEnabled: wizard.referralsEnabled,
        referralRewardType: wizard.referralRewardType,
        maxReferralsPerUser: wizard.maxReferralsPerUser,

        missionAllowedTypes: wizard.missionAllowedTypes,
        missionMaxCount: wizard.missionMaxCount,
        missionTokenPool: wizard.missionTokenPool,
        missionVisibility: wizard.missionVisibility,
        missionUnlockStrategy: wizard.missionUnlockStrategy,

        rewardCategories: wizard.rewardCategories,
        rewardInventoryEnabled: wizard.rewardInventoryEnabled,
        rewardTokenEconomyEnabled: wizard.rewardTokenEconomyEnabled,
        rewardPerUserLimit: wizard.rewardPerUserLimit,

        supportEmail: wizard.supportEmail || user.email,
        supportPhone: wizard.supportPhone,
        website: wizard.website,
        discordUrl: wizard.discordUrl,
        instagramUrl: wizard.instagramUrl,
        linkedinUrl: wizard.linkedinUrl,
        twitterUrl: wizard.twitterUrl,
        youtubeUrl: wizard.youtubeUrl,

        imageUrl: wizard.imageUrl || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80',
        bannerUrl: wizard.bannerUrl || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80',
        logoUrl: wizard.logoUrl || '',

        hostId: user.id,
        status: 'Upcoming' as EventStatus,
        publishedAt: new Date().toISOString(),
        registeredCount: 0,
        checkInCount: 0,
        tokenEconomyActive: true
      };

      const newEvent = await db.createEvent(
        user.id,
        wizard.name,
        wizard.description,
        wizard.startDate,
        wizard.endDate,
        wizard.imageUrl || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80',
        wizard.category,
        wizard.tags ? wizard.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
        wizard.venueAddress,
        parseFloat(wizard.lat) || undefined,
        parseFloat(wizard.lng) || undefined,
        wizard.organizationId || undefined,
        'Upcoming',
        eventData
      );
      localStorage.removeItem('nomad_event_wizard_draft');
      toast.success("Event Published Successfully!");
      navigate(`/event/${newEvent.id}`);
    } catch (err) {
      console.error("Error publishing event:", err);
      toast.error("Failed to publish event. Please check inputs.");
    } finally {
      setIsPublishing(false);
    }
  };

  const addTimelineItem = () => {
    if (!newTimeline.title || !newTimeline.startTime) {
      toast.error("Timeline title and start time are required.");
      return;
    }
    const item = {
      id: `item-${Date.now()}`,
      ...newTimeline
    };
    updateWizard('timelineItems', [...wizard.timelineItems, item]);
    setNewTimeline({
      title: '',
      description: '',
      location: '',
      date: '',
      startTime: '',
      endTime: '',
      category: 'Session'
    });
    toast.success("Added timeline item.");
  };

  const removeTimelineItem = (id: string) => {
    updateWizard('timelineItems', wizard.timelineItems.filter(i => i.id !== id));
  };

  const addCoordinatorInvite = () => {
    if (!coordEmailInput || !coordEmailInput.includes('@')) {
      toast.error("Please enter a valid coordinator email.");
      return;
    }
    const exists = wizard.coordinatorInvites.some(c => c.email.toLowerCase() === coordEmailInput.toLowerCase());
    if (exists) {
      toast.error("Email already invited.");
      return;
    }
    updateWizard('coordinatorInvites', [
      ...wizard.coordinatorInvites,
      { email: coordEmailInput, permissions: { ...coordPermsInput } }
    ]);
    setCoordEmailInput('');
    toast.success("Coordinator invited.");
  };

  const removeCoordinatorInvite = (index: number) => {
    updateWizard('coordinatorInvites', wizard.coordinatorInvites.filter((_, i) => i !== index));
  };

  const currentTagsList = wizard.tags 
    ? wizard.tags.split(',').map(t => t.trim().toLowerCase()).filter(Boolean) 
    : [];

  const filteredTagSuggestions = PRESET_TAGS.filter(t => 
    t.includes(tagInput.toLowerCase().trim()) && !currentTagsList.includes(t)
  );

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-zinc-100 py-6 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-[1536px] mx-auto space-y-6">
        
        {/* App Header Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#2A2A2A] pb-5">
          <div>
            <h1 className="text-3xl md:text-4xl font-extrabold text-white font-sans tracking-tight">Create Your Event</h1>
            <p className="text-xs md:text-sm text-zinc-400 mt-1">Configure operational settings, venue, schedule, fees & coordinators.</p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {isSaving ? (
              <div className="w-8 h-8 rounded-lg bg-[#1A1A1A] border border-[#2A2A2A] flex items-center justify-center text-zinc-500 shrink-0" title="Autosaving...">
                <Loader2 size={14} className="animate-spin text-[#c9ff00]" />
              </div>
            ) : (
              <div className="w-8 h-8 rounded-lg bg-[#1A1A1A] border border-[#2A2A2A] flex items-center justify-center text-zinc-400 shrink-0" title="Draft saved">
                <Check size={14} className="text-[#c9ff00]" />
              </div>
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
              className="text-xs text-zinc-400 hover:text-white border border-[#2A2A2A] bg-[#1A1A1A] hover:bg-[#252525] px-3 py-1.5 rounded-lg cursor-pointer"
            >
              Reset Draft
            </Button>
          </div>
        </div>

        {/* Main Grid: Vertical Timeline Stepper (Left) + Form Step Content (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: Vertical Timeline Stepper (Desktop) & Mobile Bar */}
          <div className="lg:col-span-4 xl:col-span-3 space-y-4 lg:sticky lg:top-24">
            
            {/* Desktop Vertical Timeline */}
            <div className="hidden lg:block pr-6 border-r border-zinc-800/60">
              <div className="space-y-1 pr-1">
                {WIZARD_STEPS.map((step, idx) => {
                  const Icon = step.icon;
                  const isActive = currentStep === step.id;
                  const isCompleted = currentStep > step.id;

                  return (
                    <div key={step.id} className="relative flex items-stretch">
                      {/* Left Side: Segmented vertical lines and the circle icon */}
                      <div className="flex flex-col items-center shrink-0 w-8 relative select-none">
                        {/* Top Line Segment */}
                        {idx > 0 ? (
                          <div className={`w-[1px] flex-1 transition-all duration-300 ${isCompleted ? 'bg-[#c9ff00]/40' : 'bg-zinc-800/40'}`} />
                        ) : (
                          <div className="h-2" />
                        )}

                        {/* Circle Indicator */}
                        <div className={`my-1 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 shrink-0 ${
                          isActive 
                            ? 'bg-[#c9ff00] text-black shadow-md shadow-[#c9ff00]/20' 
                            : isCompleted 
                            ? 'bg-[#c9ff00]/10 text-[#c9ff00] border border-[#c9ff00]/30' 
                            : 'bg-zinc-900/60 text-zinc-500 border border-zinc-800'
                        }`}>
                          {isCompleted ? <Check size={13} className="text-[#c9ff00]" /> : <Icon size={13} />}
                        </div>

                        {/* Bottom Line Segment */}
                        {idx < WIZARD_STEPS.length - 1 ? (
                          <div className={`w-[1px] flex-1 transition-all duration-300 ${currentStep > step.id + 1 ? 'bg-[#c9ff00]/40' : 'bg-zinc-800/40'}`} />
                        ) : (
                          <div className="h-2" />
                        )}
                      </div>

                      {/* Right Side: Interactive Button for the Step */}
                      <button
                        type="button"
                        onClick={() => handleStepClick(step.id)}
                        className={`flex-1 text-left flex items-center gap-2 py-2 px-3 rounded-xl transition-all duration-200 relative ml-2.5 cursor-pointer my-1 ${
                          isActive 
                            ? 'bg-[#c9ff00]/5 border border-[#c9ff00]/15 text-white font-bold' 
                            : 'hover:bg-zinc-900/40 text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <span className={`text-xs block truncate transition-colors ${isActive ? 'text-white font-bold' : isCompleted ? 'text-zinc-200' : 'text-zinc-400'}`}>
                            {step.title}
                          </span>
                        </div>
                        {isActive && <span className="w-1.5 h-1.5 rounded-full bg-[#c9ff00] animate-pulse shrink-0" />}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Mobile Horizontal Stepper */}
            <div className="lg:hidden pb-4 border-b border-[#2A2A2A]">
              {(() => {
                const step = WIZARD_STEPS.find(s => s.id === currentStep);
                if (!step) return null;
                const Icon = step.icon;
                return (
                  <div className="flex items-center justify-between bg-[#131313] border border-[#2A2A2A] px-4 py-3 rounded-2xl">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-[#c9ff00]/10 border border-[#c9ff00]/20 flex items-center justify-center">
                        <Icon size={16} className="text-[#c9ff00]" />
                      </div>
                      <div className="text-left">
                        <span className="text-[10px] font-extrabold text-[#c9ff00] uppercase tracking-widest font-mono">Current Step</span>
                        <h4 className="text-sm font-bold text-white leading-tight mt-0.5">{step.title}</h4>
                      </div>
                    </div>
                    {/* Visual progress fraction */}
                    <div className="text-xs font-mono font-bold text-zinc-500 bg-[#1A1A1A] border border-[#2A2A2A] px-2.5 py-1 rounded-lg">
                      {currentStep} / {WIZARD_STEPS.length}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>

          {/* Right Column: Form Step Content Container */}
          <div className="lg:col-span-8 xl:col-span-9 space-y-8 pb-12">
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
                        Basic Information
                      </h2>
                      <p className="text-xs text-zinc-400 mt-1">Core branding and discoverability information for your event.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div className="space-y-1.5 md:col-span-2">
                        <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider select-none">Event Name *</label>
                        <input 
                          type="text" 
                          value={wizard.name}
                          onChange={(e) => updateWizard('name', e.target.value)}
                          placeholder="e.g. NOMAD Global AI Hackathon 2026"
                          className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider select-none">Short Name / Abbreviation</label>
                        <input 
                          type="text" 
                          value={wizard.shortName}
                          onChange={(e) => updateWizard('shortName', e.target.value)}
                          placeholder="e.g. NOMAD-AI-26"
                          className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider select-none">Organization Host</label>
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
                        <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider select-none">Description *</label>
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
                        <label className="block text-xs font-bold text-zinc-300 uppercase tracking-wider select-none">Media Assets & Branding</label>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          {/* Cover Image */}
                          <div className="space-y-2">
                            <span className="text-[11px] text-zinc-400 block font-mono select-none">Cover Image URL</span>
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
                            <span className="text-[11px] text-zinc-400 block font-mono select-none">Banner URL</span>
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
                            <span className="text-[11px] text-zinc-400 block font-mono select-none">Logo URL</span>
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

                      {/* Primary Category */}
                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider select-none">Primary Category *</label>
                        <select
                          value={wizard.category}
                          onChange={(e) => handleCategoryChange(e.target.value)}
                          className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                        >
                          {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                        </select>
                      </div>

                      {/* Subcategory Dropdown */}
                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider select-none">Subcategory *</label>
                        <select
                          value={wizard.subcategory}
                          onChange={(e) => updateWizard('subcategory', e.target.value)}
                          className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                        >
                          {(CATEGORY_SUBCATEGORIES[wizard.category] || ['General']).map(sub => (
                            <option key={sub} value={sub}>{sub}</option>
                          ))}
                        </select>
                      </div>

                      {/* Autocomplete Tag Pills */}
                      <div className="space-y-1.5 md:col-span-2">
                        <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider select-none">Event Tags</label>
                        
                        {/* Chips list */}
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                          {currentTagsList.map(tag => (
                            <span 
                              key={tag} 
                              className="inline-flex items-center gap-1.5 bg-[#1A1A1A] border border-[#2A2A2A] text-zinc-200 text-xs px-3 py-1.5 rounded-lg font-mono"
                            >
                              #{tag}
                              <button 
                                type="button" 
                                onClick={() => removeTag(tag)}
                                className="text-zinc-500 hover:text-red-400 transition-colors cursor-pointer"
                              >
                                <X size={12} />
                              </button>
                            </span>
                          ))}
                        </div>

                        {/* Autocomplete Input */}
                        <div className="relative">
                          <input 
                            type="text" 
                            value={tagInput}
                            onFocus={() => setShowTagSuggestions(true)}
                            onChange={(e) => {
                              setTagInput(e.target.value);
                              setShowTagSuggestions(true);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                addTag(tagInput);
                              }
                            }}
                            placeholder="Type to search tags or press Enter..."
                            className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                          />

                          {showTagSuggestions && tagInput.trim().length > 0 && filteredTagSuggestions.length > 0 && (
                            <div className="absolute left-0 right-0 top-full mt-1 bg-[#181818] border border-[#2A2A2A] rounded-xl shadow-2xl z-50 overflow-hidden max-h-48 overflow-y-auto">
                              {filteredTagSuggestions.map(sugg => (
                                <button
                                  key={sugg}
                                  type="button"
                                  onClick={() => addTag(sugg)}
                                  className="w-full text-left px-4 py-2.5 text-xs text-zinc-300 hover:bg-[#252525] hover:text-[#c9ff00] transition-colors flex items-center justify-between font-mono cursor-pointer"
                                >
                                  <span>#{sugg}</span>
                                  <Plus size={12} />
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="space-y-1.5 md:col-span-2">
                        <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider select-none">Visibility</label>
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
                        Event Classification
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
                            className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between cursor-pointer ${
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
                        Registration Configuration
                      </h2>
                      <p className="text-xs text-zinc-400 mt-1">Control entry requirements, team sizes, capacity limits, and approval policies.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider select-none">Registration Type</label>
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
                        <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider select-none">Initial Status</label>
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
                        <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider select-none">Max Capacity / Seat Limit</label>
                        <input 
                          type="number" 
                          value={wizard.maxRegistrations} 
                          onChange={(e) => updateWizard('maxRegistrations', parseInt(e.target.value) || 0)}
                          className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider select-none">Approval Policy</label>
                        <select
                          value={wizard.approvalRequired ? 'Yes' : 'No'}
                          onChange={(e) => updateWizard('approvalRequired', e.target.value === 'Yes')}
                          className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                        >
                          <option value="No">Instant Approval</option>
                          <option value="Yes">Manual Approval Required</option>
                        </select>
                      </div>

                      {/* Registration Opens */}
                      <DateTimeSelector
                        label="Registration Opens"
                        value={wizard.registrationOpens}
                        onChange={(val) => updateWizard('registrationOpens', val)}
                        required
                        actionButton={
                          <button 
                            type="button" 
                            onClick={() => updateWizard('registrationOpens', new Date().toISOString())}
                            className="text-[10px] text-[#c9ff00] hover:underline font-mono cursor-pointer"
                          >
                            Set to Now
                          </button>
                        }
                      />

                      {/* Registration Deadline */}
                      <DateTimeSelector
                        label="Registration Deadline"
                        value={wizard.registrationCloses}
                        onChange={(val) => updateWizard('registrationCloses', val)}
                        required
                        actionButton={
                          wizard.startDate && (
                            <button 
                              type="button" 
                              onClick={() => updateWizard('registrationCloses', wizard.startDate)}
                              className="text-[10px] text-[#c9ff00] hover:underline font-mono cursor-pointer"
                            >
                              Closes at Event Start
                            </button>
                          )
                        }
                      />
                    </div>

                    {/* Team Configuration Section */}
                    {(wizard.regType === 'Group' || wizard.regType === 'Solo + Group') && (
                      <div className="p-5 rounded-xl border border-[#2A2A2A] bg-[#1A1A1A] space-y-4">
                        <h3 className="text-sm font-bold text-white uppercase tracking-wider text-[#c9ff00]">Team / Group Rules</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="text-xs text-zinc-400 block mb-1 select-none">Min Team Size</label>
                            <input 
                              type="number" 
                              value={wizard.minTeamSize} 
                              onChange={(e) => updateWizard('minTeamSize', parseInt(e.target.value) || 1)}
                              className="w-full px-3 h-10 bg-[#131313] border border-[#2A2A2A] rounded-lg text-white text-sm"
                            />
                          </div>
                          <div>
                            <label className="text-xs text-zinc-400 block mb-1 select-none">Max Team Size</label>
                            <input 
                              type="number" 
                              value={wizard.maxTeamSize} 
                              onChange={(e) => updateWizard('maxTeamSize', parseInt(e.target.value) || 1)}
                              className="w-full px-3 h-10 bg-[#131313] border border-[#2A2A2A] rounded-lg text-white text-sm"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
                          <CustomCheckbox 
                            label="Allow Team Edits" 
                            checked={wizard.allowTeamEdits} 
                            onChange={(v) => updateWizard('allowTeamEdits', v)} 
                          />
                          <CustomCheckbox 
                            label="Allow Late Joining" 
                            checked={wizard.allowLateJoining} 
                            onChange={(v) => updateWizard('allowLateJoining', v)} 
                          />
                          <CustomCheckbox 
                            label="Allow Team Merge" 
                            checked={wizard.allowTeamMerge} 
                            onChange={(v) => updateWizard('allowTeamMerge', v)} 
                          />
                          <CustomCheckbox 
                            label="Leader Rights" 
                            checked={wizard.teamLeaderPermissions} 
                            onChange={(v) => updateWizard('teamLeaderPermissions', v)} 
                          />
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
                        Venue & Accommodation
                      </h2>
                      <p className="text-xs text-zinc-400 mt-1">Specify location, online links, maps coordinates, and accommodation details.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div className="space-y-1.5 md:col-span-2">
                        <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider select-none">Venue Name</label>
                        <input 
                          type="text" 
                          value={wizard.venueName} 
                          onChange={(e) => updateWizard('venueName', e.target.value)}
                          placeholder="e.g. Innovation Hall, Convention Center"
                          className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                        />
                      </div>

                      <div className="space-y-1.5 md:col-span-2">
                        <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider select-none">Address *</label>
                        <input 
                          type="text" 
                          value={wizard.venueAddress} 
                          onChange={(e) => updateWizard('venueAddress', e.target.value)}
                          placeholder="Street address, building name, floor..."
                          className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider select-none">City</label>
                        <input 
                          type="text" 
                          value={wizard.venueCity} 
                          onChange={(e) => updateWizard('venueCity', e.target.value)}
                          className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider select-none">State / Province</label>
                        <input 
                          type="text" 
                          value={wizard.venueState} 
                          onChange={(e) => updateWizard('venueState', e.target.value)}
                          className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider select-none">Country</label>
                        <input 
                          type="text" 
                          value={wizard.venueCountry} 
                          onChange={(e) => updateWizard('venueCountry', e.target.value)}
                          className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider select-none">Google Maps Link</label>
                        <input 
                          type="text" 
                          value={wizard.venueMapsUrl} 
                          onChange={(e) => updateWizard('venueMapsUrl', e.target.value)}
                          placeholder="https://maps.google.com/..."
                          className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                        />
                      </div>

                      <div className="space-y-1.5 md:col-span-2">
                        <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider select-none">Online Meeting Link (if Hybrid or Virtual)</label>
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
                        <CustomCheckbox 
                          label="Provide Accommodation" 
                          checked={wizard.accommodationProvided} 
                          onChange={(v) => updateWizard('accommodationProvided', v)} 
                        />
                      </div>

                      {wizard.accommodationProvided && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                          <div>
                            <label className="text-xs text-zinc-400 block mb-1 select-none">Accommodation Cost ({wizard.currency})</label>
                            <input 
                              type="number" 
                              value={wizard.accommodationCost} 
                              onChange={(e) => updateWizard('accommodationCost', parseFloat(e.target.value) || 0)}
                              className="w-full px-3 h-10 bg-[#131313] border border-[#2A2A2A] rounded-lg text-white text-sm"
                            />
                          </div>
                          <div>
                            <label className="text-xs text-zinc-400 block mb-1 select-none">Contact Person Name</label>
                            <input 
                              type="text" 
                              value={wizard.accommodationContactPerson} 
                              onChange={(e) => updateWizard('accommodationContactPerson', e.target.value)}
                              className="w-full px-3 h-10 bg-[#131313] border border-[#2A2A2A] rounded-lg text-white text-sm"
                            />
                          </div>
                          <div>
                            <label className="text-xs text-zinc-400 block mb-1 select-none">Contact Phone</label>
                            <input 
                              type="text" 
                              value={wizard.accommodationPhone} 
                              onChange={(e) => updateWizard('accommodationPhone', e.target.value)}
                              className="w-full px-3 h-10 bg-[#131313] border border-[#2A2A2A] rounded-lg text-white text-sm"
                            />
                          </div>
                          <div>
                            <label className="text-xs text-zinc-400 block mb-1 select-none">Contact Email</label>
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
                        Event Schedule & Dates
                      </h2>
                      <p className="text-xs text-zinc-400 mt-1">Set overall start and end dates, then add key milestones and sessions.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <DateTimeSelector
                        label="Event Start Date & Time"
                        value={wizard.startDate}
                        onChange={(val) => {
                          updateWizard('startDate', val);
                          if (val && !wizard.endDate) {
                            const startDateObj = new Date(val);
                            startDateObj.setDate(startDateObj.getDate() + 1);
                            updateWizard('endDate', startDateObj.toISOString());
                          }
                        }}
                        required
                      />

                      <DateTimeSelector
                        label="Event End Date & Time"
                        value={wizard.endDate}
                        onChange={(val) => updateWizard('endDate', val)}
                        required
                      />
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
                      <Button onClick={addTimelineItem} className="bg-[#c9ff00] text-black font-bold text-xs h-9 px-4 rounded-lg flex items-center gap-1.5 cursor-pointer">
                        <Plus size={14} /> Add Timeline Entry
                      </Button>
                    </div>

                    {/* Timeline List */}
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider block select-none">Configured Schedule Items ({wizard.timelineItems.length})</label>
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
                              <button onClick={() => removeTimelineItem(item.id)} className="text-red-400 hover:text-red-300 p-1 cursor-pointer">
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
                        Registration Fees & Payments
                      </h2>
                      <p className="text-xs text-zinc-400 mt-1">Configure ticket fees and accepted payment gateways. Zero extra platform fees.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider select-none">Registration Mode</label>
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
                        <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider select-none">Currency</label>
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
                            <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider select-none">Solo Attendee Fee</label>
                            <input 
                              type="number" 
                              value={wizard.soloFee} 
                              onChange={(e) => updateWizard('soloFee', parseFloat(e.target.value) || 0)}
                              className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                            />
                          </div>

                          <div className="space-y-1.5">
                            <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider select-none">Group / Team Fee</label>
                            <input 
                              type="number" 
                              value={wizard.groupFee} 
                              onChange={(e) => updateWizard('groupFee', parseFloat(e.target.value) || 0)}
                              className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm focus:outline-none focus:border-[#c9ff00]"
                            />
                          </div>
                        </>
                      )}
                    </div>

                    {/* Accepted Payment Methods */}
                    <div className="p-5 rounded-xl border border-[#2A2A2A] bg-[#1A1A1A] space-y-3">
                      <label className="text-xs font-bold text-white uppercase tracking-wider block text-[#c9ff00] select-none">Supported Payment Gateways</label>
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
                              className={`px-3.5 py-2 rounded-xl text-xs font-mono border transition-all cursor-pointer ${
                                active ? 'bg-[#c9ff00]/20 border-[#c9ff00] text-[#c9ff00] font-bold' : 'bg-[#131313] border-[#2A2A2A] text-zinc-400 hover:border-zinc-500'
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
                        Referral Program
                      </h2>
                      <p className="text-xs text-zinc-400 mt-1">Incentivize participants to invite peers with custom referral reward tokens.</p>
                    </div>

                    <div className="p-5 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl flex items-center justify-between">
                      <div>
                        <span className="text-sm font-bold text-white block select-none">Enable Referral Program</span>
                        <span className="text-xs text-zinc-400">Generate personal invite links for each registered attendee.</span>
                      </div>
                      <CustomCheckbox 
                        label="Enabled" 
                        checked={wizard.referralsEnabled} 
                        onChange={(v) => updateWizard('referralsEnabled', v)} 
                      />
                    </div>

                    {wizard.referralsEnabled && (
                      <div className="p-5 rounded-xl border border-[#2A2A2A] bg-[#1A1A1A] space-y-5">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                          <div className="space-y-1.5">
                            <label className="text-xs text-zinc-300 font-bold block select-none">Bonus Tokens Per Friend Invited</label>
                            <input 
                              type="number" 
                              value={wizard.bonusTokensPerReferral} 
                              onChange={(e) => updateWizard('bonusTokensPerReferral', parseInt(e.target.value) || 0)}
                              className="w-full px-4 h-11 bg-[#131313] border border-[#2A2A2A] rounded-xl text-white text-sm"
                            />
                            <span className="text-[10px] text-zinc-500 font-mono">Tokens credited when referred friend completes registration.</span>
                          </div>

                          <div className="space-y-1.5">
                            <label className="text-xs text-zinc-300 font-bold block select-none">Max Invites Per Attendee</label>
                            <input 
                              type="number" 
                              value={wizard.maxReferralsPerUser} 
                              onChange={(e) => updateWizard('maxReferralsPerUser', parseInt(e.target.value) || 0)}
                              className="w-full px-4 h-11 bg-[#131313] border border-[#2A2A2A] rounded-xl text-white text-sm"
                            />
                            <span className="text-[10px] text-zinc-500 font-mono">Maximum referral reward limit per participant.</span>
                          </div>
                        </div>

                        <div className="p-4 bg-[#131313] border border-[#2A2A2A] rounded-xl flex items-start gap-3">
                          <Sparkles size={18} className="text-[#c9ff00] shrink-0 mt-0.5" />
                          <div className="text-xs text-zinc-300 space-y-1">
                            <span className="font-bold text-white block">How it works</span>
                            <p className="text-zinc-400">Attendees get an exclusive referral code on their registration dashboard. When peers register using their link, tokens are added directly to their event wallet for store rewards.</p>
                          </div>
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
                        Coordinators & Permissions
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
                          <CustomCheckbox 
                            key={permKey}
                            label={permKey.replace(/([A-Z])/g, ' $1')}
                            checked={Boolean(val)}
                            onChange={(checkedVal) => setCoordPermsInput({ ...coordPermsInput, [permKey]: checkedVal })}
                          />
                        ))}
                      </div>

                      <Button onClick={addCoordinatorInvite} className="bg-[#c9ff00] text-black font-bold text-xs h-9 px-4 rounded-lg flex items-center gap-1.5 cursor-pointer">
                        <Plus size={14} /> Add Coordinator Invite
                      </Button>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider block select-none">Invited Coordinators ({wizard.coordinatorInvites.length})</label>
                      {wizard.coordinatorInvites.map((c, idx) => (
                        <div key={idx} className="p-3 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl flex items-center justify-between">
                          <div>
                            <span className="text-xs font-bold text-white">{c.email}</span>
                            <p className="text-[10px] text-zinc-400 font-mono">
                              Permissions: {Object.keys(c.permissions).filter(k => (c.permissions as any)[k]).join(', ')}
                            </p>
                          </div>
                          <button onClick={() => removeCoordinatorInvite(idx)} className="text-red-400 p-1 cursor-pointer">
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
                        Mission Foundation Settings
                      </h2>
                      <p className="text-xs text-zinc-400 mt-1">Configure mission defaults, token budget, and unlock policies.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider select-none">Total Event Token Pool</label>
                        <input 
                          type="number" 
                          value={wizard.missionTokenPool} 
                          onChange={(e) => updateWizard('missionTokenPool', parseInt(e.target.value) || 0)}
                          className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider select-none">Mission Unlock Strategy</label>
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
                      <label className="text-xs font-bold text-white uppercase tracking-wider block text-[#c9ff00] select-none">Allowed Mission Verification Types</label>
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
                              className={`px-3 py-2 rounded-xl text-xs font-mono border transition-all cursor-pointer ${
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
                        Reward Foundation Settings
                      </h2>
                      <p className="text-xs text-zinc-400 mt-1">Setup token economy, inventory rules, and reward limits.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider select-none">Per-User Redemption Limit</label>
                        <input 
                          type="number" 
                          value={wizard.rewardPerUserLimit} 
                          onChange={(e) => updateWizard('rewardPerUserLimit', parseInt(e.target.value) || 1)}
                          className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider select-none">Token Economy</label>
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
                      <label className="text-xs font-bold text-white uppercase tracking-wider block text-[#c9ff00] select-none">Supported Reward Categories</label>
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
                              className={`px-3 py-2 rounded-xl text-xs font-mono border transition-all cursor-pointer ${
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
                        Support & Social Media Links
                      </h2>
                      <p className="text-xs text-zinc-400 mt-1">Provide attendee help channels and official event social links.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider select-none">Support Email</label>
                        <input 
                          type="email" 
                          value={wizard.supportEmail} 
                          onChange={(e) => updateWizard('supportEmail', e.target.value)}
                          placeholder="support@event.com"
                          className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider select-none">Website URL</label>
                        <input 
                          type="text" 
                          value={wizard.website} 
                          onChange={(e) => updateWizard('website', e.target.value)}
                          placeholder="https://..."
                          className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider select-none">Discord Community Link</label>
                        <input 
                          type="text" 
                          value={wizard.discordUrl} 
                          onChange={(e) => updateWizard('discordUrl', e.target.value)}
                          placeholder="https://discord.gg/..."
                          className="w-full px-4 h-11 bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl text-white text-sm"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider select-none">X / Twitter Handle or Link</label>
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
                        Pre-Publish Audit & Review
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
                        <p className="text-[11px] text-zinc-400">{wizard.category} • {wizard.subcategory}</p>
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
                          <span className="text-xs font-bold text-zinc-300">Schedule & Timing</span>
                          {wizard.startDate && wizard.endDate ? (
                            <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/30">Set</Badge>
                          ) : (
                            <Badge className="bg-red-500/10 text-red-400 border-red-500/30">Required</Badge>
                          )}
                        </div>
                        <p className="text-xs text-white font-bold">{wizard.startDate ? formatReadableDateTime(wizard.startDate) : 'Start date missing'}</p>
                        <p className="text-[11px] text-zinc-400">Items: {wizard.timelineItems.length} schedule entries</p>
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

                    {!isPublishable && (
                      <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs text-amber-300 flex items-start gap-2.5">
                        <AlertCircle size={18} className="shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold block mb-1">Incomplete required fields:</span>
                          <ul className="list-disc pl-4 space-y-0.5 text-amber-200/80">
                            {validationErrors.map((err, i) => <li key={i}>{err}</li>)}
                          </ul>
                        </div>
                      </div>
                    )}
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
                className="text-xs text-zinc-400 hover:text-white flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ArrowLeft size={16} /> Previous
              </Button>



              {currentStep === WIZARD_STEPS.length ? (
                <div className="relative group">
                  <Button
                    onClick={handlePublish}
                    disabled={!isPublishable || isPublishing}
                    className={`font-extrabold px-7 py-3 rounded-xl text-xs flex items-center gap-2 transition-all shadow-lg ${
                      isPublishable && !isPublishing
                        ? 'bg-[#c9ff00] hover:bg-[#b8e600] text-black shadow-[#c9ff00]/10 cursor-pointer'
                        : 'bg-[#1E1E1E] text-zinc-500 border border-[#2A2A2A] cursor-not-allowed opacity-60'
                    }`}
                  >
                    {isPublishing ? <Loader2 className="animate-spin" size={16} /> : <Sparkles size={16} />}
                    Publish Event Now
                  </Button>
                  {!isPublishable && (
                    <div className="absolute right-0 bottom-full mb-2 w-72 p-3 bg-[#181818] border border-[#2A2A2A] rounded-xl text-[11px] text-zinc-400 shadow-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                      <span className="text-amber-400 font-bold block mb-1">Required before publishing:</span>
                      <ul className="list-disc pl-4 space-y-0.5 text-zinc-300">
                        {validationErrors.map((err, i) => (
                          <li key={i}>{err}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ) : (
                <Button
                  onClick={() => {
                    const stepErrors = validateStep(currentStep);
                    if (stepErrors.length > 0) {
                      toast.error(`Please complete this step first: ${stepErrors[0]}`);
                      return;
                    }
                    setCurrentStep(prev => Math.min(WIZARD_STEPS.length, prev + 1));
                  }}
                  className="bg-[#1A1A1A] hover:bg-[#252525] border border-[#2A2A2A] text-white text-xs font-medium px-5 py-2.5 rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  Next Step <ArrowRight size={16} />
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
