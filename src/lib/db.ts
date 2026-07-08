import { AuthenticationService } from '../modules/auth/services/authService';
import { UserService } from '../modules/users/services/userService';
import { ProfileService } from '../modules/profiles/services/profileService';
import { EventService } from '../modules/events/services/eventService';
import { MissionService } from '../modules/missions/services/missionService';
import { RewardService } from '../modules/rewards/services/rewardService';
import { WalletService } from '../modules/wallet/services/walletService';
import { BadgeService } from '../modules/badges/services/badgeService';
import { LeaderboardService } from '../modules/leaderboard/services/leaderboardService';
import { NotificationService } from '../modules/notifications/services/notificationService';
import { SearchService } from '../modules/search/services/searchService';
import { OrganizationService } from '../modules/organizations/services/organizationService';

export const db = {
  // Authentication
  ...AuthenticationService,
  
  // Users
  ...UserService,
  
  // Profile
  ...ProfileService,
  
  // Events
  ...EventService,
  
  // Missions
  ...MissionService,
  
  // Rewards
  ...RewardService,
  
  // Wallet
  ...WalletService,
  
  // Badges
  ...BadgeService,
  
  // Leaderboard
  ...LeaderboardService,

  // Notifications
  ...NotificationService,

  // Search
  ...SearchService,

  // Organizations
  ...OrganizationService
};
