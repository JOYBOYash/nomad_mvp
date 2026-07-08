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
  websiteUrl?: string;
  createdAt: string;
  ownerId: string;
  membersCount?: number;
}

export interface Event {
  id: string;
  creatorId: string;
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  status: EventStatus;
  imageUrl?: string;
  category?: string;
  tags?: string[];
  locationAddress?: string;
  lat?: number;
  lng?: number;
  createdAt: string;
  updatedAt: string;
  organizationId?: string; // Links event to an organization/sponsor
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

export interface EventUpdate {
  id: string;
  eventId: string;
  title: string;
  description: string;
  createdAt: string;
}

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
  | 'Coordinator Invitation'
  | 'Referral Reward'
  | 'Badge Earned'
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

