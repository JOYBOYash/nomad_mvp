import { UserReferralInfo, ReferralTier, TokenTransaction } from '@/src/types';
import { generateId } from '@/src/lib/utils';
import { firestoreDb, cleanPayload } from '@/src/lib/firebase';
import { collection, doc, getDoc, getDocs, setDoc, query, where, updateDoc, writeBatch } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '@/src/lib/firestoreErrorHandler';

export const ReferralService = {
  // Default tiers if none configured
  getDefaultTiers(): ReferralTier[] {
    return [
      { minReferrals: 2, rewardName: 'Novice Promoter Badge', bonusTokens: 25, rewardType: 'Badge' },
      { minReferrals: 5, rewardName: 'Referral Pro Merch Pack', bonusTokens: 75, rewardType: 'Token' },
      { minReferrals: 10, rewardName: 'VIP Networking Dinner Access', bonusTokens: 200, rewardType: 'Access' }
    ];
  },

  async getOrCreateUserReferralInfo(userId: string, eventId: string): Promise<UserReferralInfo> {
    const id = `${userId}_${eventId}`;
    try {
      const ref = doc(firestoreDb, 'userReferrals', id);
      const snap = await getDoc(ref);
      
      if (snap.exists()) {
        return snap.data() as UserReferralInfo;
      } else {
        // Generate a random unique 6-character code
        const referralCode = `NOMAD-${generateId().slice(0, 4).toUpperCase()}`;
        const info: UserReferralInfo = {
          id,
          userId,
          eventId,
          referralCode,
          visitsCount: 0,
          conversionsCount: 0,
          claimedTierIndices: []
        };
        await setDoc(ref, cleanPayload(info));
        return info;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `userReferrals/${id}`);
      throw error;
    }
  },

  async incrementReferralVisits(referralCode: string): Promise<void> {
    try {
      const q = query(collection(firestoreDb, 'userReferrals'), where('referralCode', '==', referralCode));
      const snap = await getDocs(q);
      if (!snap.empty) {
        const docRef = snap.docs[0].ref;
        const currentVisits = snap.docs[0].data().visitsCount || 0;
        await updateDoc(docRef, { visitsCount: currentVisits + 1 });
      }
    } catch (error) {
      console.error("Failed to increment referral visits:", error);
    }
  },

  async claimReferralTier(userId: string, eventId: string, tierIndex: number, tiers: ReferralTier[]): Promise<void> {
    const id = `${userId}_${eventId}`;
    try {
      const ref = doc(firestoreDb, 'userReferrals', id);
      const snap = await getDoc(ref);
      if (!snap.exists()) throw new Error("Referral info not found");
      const info = snap.data() as UserReferralInfo;

      const tier = tiers[tierIndex];
      if (!tier) throw new Error("Invalid tier index");

      if (info.conversionsCount < tier.minReferrals) {
        throw new Error(`You need at least ${tier.minReferrals} successful referrals to claim this reward.`);
      }

      if (info.claimedTierIndices.includes(tierIndex)) {
        throw new Error("You have already claimed this tier reward.");
      }

      const claimedTierIndices = [...info.claimedTierIndices, tierIndex];
      
      // Update in DB and distribute tokens
      const batch = writeBatch(firestoreDb);
      batch.update(ref, { claimedTierIndices });

      if (tier.bonusTokens > 0) {
        const txId = generateId();
        const tx: TokenTransaction = {
          id: txId,
          eventId,
          userId,
          amount: tier.bonusTokens,
          type: 'Earned',
          reason: `Referral Tier ${tierIndex + 1} Claimed: ${tier.rewardName}`,
          createdAt: new Date().toISOString()
        };
        batch.set(doc(firestoreDb, 'transactions', txId), cleanPayload(tx));
      }

      // Add Notification
      const notifId = generateId();
      batch.set(doc(firestoreDb, 'notifications', notifId), {
        id: notifId,
        userId,
        type: 'Referral Reward',
        title: 'Referral Reward Claimed! 🏆',
        description: `You have successfully claimed the "${tier.rewardName}" reward! Added ${tier.bonusTokens} tokens to your event wallet.`,
        eventId,
        read: false,
        createdAt: new Date().toISOString()
      });

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `userReferrals/${id}/claim`);
      throw error;
    }
  },

  async getEventReferralLeaderboard(eventId: string): Promise<any[]> {
    try {
      const q = query(collection(firestoreDb, 'userReferrals'), where('eventId', '==', eventId));
      const snap = await getDocs(q);
      const usersSnap = await getDocs(collection(firestoreDb, 'users'));
      const allUsers = usersSnap.docs.map(d => d.data());

      return snap.docs.map(d => {
        const info = d.data();
        const user = allUsers.find(u => u.id === info.userId) || { name: 'Anonymous Nomad', avatarUrl: `https://api.dicebear.com/9.x/initials/svg?seed=U` };
        return {
          ...info,
          user
        };
      }).sort((a: any, b: any) => (b.conversionsCount || 0) - (a.conversionsCount || 0));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `referrals/event/${eventId}`);
      throw error;
    }
  }
};
