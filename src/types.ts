export type EventStatus = 'Draft' | 'Upcoming' | 'Live' | 'Ended' | 'Canceled';
export type MissionStatus = 'Active' | 'Completed';
export type TransactionType = 'Earned' | 'Spent';
export type BadgeTier = 'Participation' | 'Top 1' | 'Top 2-5' | 'Custom';
export type OrganizationType = 'University' | 'Student Club' | 'Community' | 'Company' | 'Sponsor' | 'Event Team';

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl: string;
  createdAt: string;
  // Extensible profile fields
  username?: string;
  bio?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  preferredLocations?: string[];
  isOpenToCoordinate?: boolean;
  featuredBadges?: string[]; // Up to 3 badge IDs shown beside username
  followersCount?: number;
  followingCount?: number;
}

export interface Organization {
  id: string;
  name: string;
  description: string;
  type: OrganizationType;
  logoUrl?: string;
  coverImageUrl?: string;
  websiteUrl?: string;
  email?: string;
  socialTwitter?: string;
  socialLinkedin?: string;
  location?: string;
  verified?: boolean;
  createdAt: string;
  ownerId: string;
  membersCount?: number;
  members?: string[]; // User IDs of members
  followers?: string[]; // User IDs of followers
}

export interface EventVenue {
  name?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
  mapsUrl?: string;
  lat?: number;
  lng?: number;
  onlineMeetingUrl?: string;
  accommodationProvided?: boolean;
  accommodationCost?: number;
  accommodationContactPerson?: string;
  accommodationPhone?: string;
  accommodationEmail?: string;
}

export interface EventRegistrationConfig {
  regType?: 'Solo' | 'Group' | 'Solo + Group';
  status?: 'Open' | 'Upcoming' | 'Closed' | 'Waitlist' | 'Approval Required';
  maxRegistrations?: number;
  registrationOpens?: string;
  registrationCloses?: string;
  approvalRequired?: boolean;
  waitlistEnabled?: boolean;
  minTeamSize?: number;
  maxTeamSize?: number;
  allowTeamEdits?: boolean;
  allowLateJoining?: boolean;
  allowTeamMerge?: boolean;
  teamLeaderPermissions?: boolean;
}

export interface EventFeesConfig {
  mode?: 'Free' | 'Paid' | 'Donation';
  currency?: string;
  soloFee?: number;
  groupFee?: number;
  taxPercent?: number;
  convenienceFee?: number;
  couponSupport?: boolean;
  paymentMethods?: ('UPI' | 'Cards' | 'Net Banking' | 'Wallet' | 'Offline')[];
}

export interface EventReferralConfig {
  enabled?: boolean;
  rewardType?: 'Tokens' | 'Discount' | 'Merch';
  tiers?: ReferralTier[];
  maxReferralsPerUser?: number;
}

export interface EventMissionSettings {
  allowedTypes?: ('Solo' | 'Group' | 'QR' | 'Photo' | 'Manual Verification' | 'Coordinator Verification')[];
  maxMissions?: number;
  tokenPool?: number;
  visibility?: 'Public' | 'Participants Only' | 'Locked';
  unlockStrategy?: 'All At Once' | 'Sequential' | 'Timed Release';
}

export interface EventRewardSettings {
  allowedCategories?: ('Merchandise' | 'Food' | 'Experience' | 'Coupons' | 'Digital')[];
  inventoryEnabled?: boolean;
  tokenEconomyEnabled?: boolean;
  perUserLimit?: number;
}

export interface EventSocialsConfig {
  supportEmail?: string;
  supportPhone?: string;
  website?: string;
  discordUrl?: string;
  instagramUrl?: string;
  linkedinUrl?: string;
  twitterUrl?: string;
  youtubeUrl?: string;
  announcementPreferences?: string;
}

export interface Event {
  id: string;
  creatorId: string;
  name: string;
  shortName?: string;
  description: string;
  startDate: string;
  endDate: string;
  status: EventStatus;
  imageUrl?: string;
  bannerUrl?: string;
  logoUrl?: string;
  category?: string;
  subcategory?: string;
  tags?: string[];
  eventTypes?: string[];
  visibility?: 'Public' | 'Private' | 'Invite Only';
  slug?: string;

  locationAddress?: string;
  lat?: number;
  lng?: number;
  venue?: EventVenue;

  createdAt: string;
  updatedAt: string;
  organizationId?: string;

  registrationConfig?: EventRegistrationConfig;
  feesConfig?: EventFeesConfig;
  referralConfig?: EventReferralConfig;
  missionSettings?: EventMissionSettings;
  rewardSettings?: EventRewardSettings;
  socialsConfig?: EventSocialsConfig;

  // Legacy flat fields maintained for backwards compatibility
  isPaid?: boolean;
  soloPrice?: number;
  teamPrice?: number;
  currency?: string;
  discountCodes?: { code: string; discountPercent: number }[];
  maxSeats?: number;
  minTeamSize?: number;
  maxTeamSize?: number;
  registrationDeadline?: string;
  registrationApprovalRequired?: boolean;
  enableReferrals?: boolean;
}

export type RegistrationType = 'Solo' | 'Group' | 'Invite Only';
export type RegistrationStatus = 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';
export type PaymentStatus = 'Free' | 'Pending' | 'Paid' | 'Failed' | 'Refunded';

export interface EventRegistration {
  id: string;
  userId: string;
  eventId: string;
  registrationType: RegistrationType;
  status: RegistrationStatus;
  paymentStatus: PaymentStatus;
  referralSource?: string;
  teamId?: string;
  soloPrice?: number;
  teamPrice?: number;
  currency?: string;
  paymentReference?: string;
  discountCodeUsed?: string;
  createdAt: string;
}

export interface EventTeam {
  id: string;
  eventId: string;
  name: string;
  leaderId: string;
  memberIds: string[]; // User IDs
  invitedIds: string[]; // User IDs (pending invitations)
  createdAt: string;
}

export interface ReferralTier {
  minReferrals: number;
  rewardName: string;
  bonusTokens: number;
  rewardType: 'Token' | 'Badge' | 'Access';
}

export interface UserReferralInfo {
  id: string; // userId_eventId
  userId: string;
  eventId: string;
  referralCode: string;
  visitsCount: number;
  conversionsCount: number;
  claimedTierIndices: number[];
}

export type TimelineItemType = 'Opening Ceremony' | 'Session' | 'Workshop' | 'Break' | 'Networking' | 'Closing Ceremony';

export interface TimelineItem {
  id: string;
  eventId: string;
  type: TimelineItemType;
  title: string;
  description: string;
  location: string;
  startTime: string;
  endTime: string;
  coordinatorId?: string;
}

export interface EventCoordinator {
  id: string; // userId_eventId
  eventId: string;
  userId: string;
  permissions: {
    manageParticipants: boolean;
    manageMissions: boolean;
    manageRewards: boolean;
    manageTimeline: boolean;
    publishUpdates: boolean;
    checkInParticipants: boolean;
  };
  status: 'Pending' | 'Accepted';
  invitedAt: string;
}

export type UpdateType = 'General' | 'Schedule Change' | 'Emergency' | 'Mission Update' | 'Reward Update' | 'Venue Update';

export interface EventUpdate {
  id: string;
  eventId: string;
  title: string;
  description: string;
  type: UpdateType;
  createdAt: string;
  publishedBy: string;
}

export interface EventParticipant { id: string; eventId: string; userId: string; joinedAt: string; }
export interface EventBookmark { id: string; eventId: string; userId: string; createdAt: string; }
export interface Mission { id: string; eventId: string; createdBy: string; title: string; description: string; tokenReward: number; isActive: boolean; createdAt: string; updatedAt: string; }
export interface UserMission { id: string; eventId: string; missionId: string; userId: string; status: 'Completed'; completedAt: string; }
export interface TokenTransaction { id: string; eventId: string; userId: string; amount: number; type: TransactionType; reason: string; createdAt: string; }
export interface Reward { id: string; eventId: string; createdBy: string; name: string; description: string; tokenCost: number; inventory: number; imageUrl?: string; createdAt: string; updatedAt: string; }
export interface Redemption { id: string; eventId: string; rewardId: string; userId: string; status: 'Redeemed'; createdAt: string; }
export interface ParticipationBadge { id: string; eventId: string; userId: string; badgeTitle: string; issueDate: string; confirmationText: string; imageUrl?: string; }
export interface BannedUser { id: string; eventId: string; userId: string; reason: string; createdAt: string; }

export interface BadgeTemplate {
  id: string;
  eventId: string;
  name: string;
  tier: BadgeTier;
  description: string;
  imageUrl?: string;
}

export type NotificationType = 
  | 'Event Update'
  | 'Mission Assigned'
  | 'Mission Completed'
  | 'Reward Redeemed'
  | 'Registration Approved'
  | 'Registration Rejected'
  | 'Coordinator Invitation'
  | 'Referral Reward'
  | 'Badge Earned'
  | 'Team Invitation'
  | 'System Announcement';

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  description: string;
  eventId?: string;
  read: boolean;
  createdAt: string;
}
