import { User, Event, Reward } from '@/src/types';

export const PermissionService = {
  canCreateEvent(user: User | null): boolean {
    return user !== null;
  },

  canManageEvent(event: Event | null, userId: string): boolean {
    if (!event) return false;
    return event.creatorId === userId;
  },

  canJoinEvent(event: Event | null, user: User | null, isBanned: boolean): boolean {
    if (!event || !user) return false;
    if (isBanned) return false;
    return event.status === 'Live' || event.status === 'Upcoming';
  },

  canCreateMission(event: Event | null, userId: string): boolean {
    return this.canManageEvent(event, userId);
  },

  canRedeemReward(reward: Reward | null, balance: number): boolean {
    if (!reward) return false;
    return reward.inventory > 0 && balance >= reward.tokenCost;
  },

  canKickParticipant(event: Event | null, userId: string): boolean {
    return this.canManageEvent(event, userId);
  },

  canApplySponsor(event: Event | null, userId: string): boolean {
    return this.canManageEvent(event, userId);
  }
};
