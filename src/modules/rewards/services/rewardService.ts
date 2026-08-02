import { Reward, Redemption, TokenTransaction } from '@/src/types';
import { generateId } from '@/src/lib/utils';
import { firestoreDb, storage } from '@/src/lib/firebase';
import { collection, doc, getDoc, getDocs, setDoc, query, where, writeBatch } from 'firebase/firestore';
import { ref, uploadString, getDownloadURL } from 'firebase/storage';
import { handleFirestoreError, OperationType } from '@/src/lib/firestoreErrorHandler';

export const RewardService = {
  async addReward(eventId: string, creatorId: string, name: string, description: string, tokenCost: number, inventory: number, imageUrl?: string): Promise<Reward> {
    const id = generateId();
    let finalImageUrl = imageUrl;
    
    try {
      const q = query(collection(firestoreDb, 'rewards'), where('eventId', '==', eventId));
      const snap = await getDocs(q);
      const existing = snap.docs.map(d => d.data() as Reward);
      
      if (existing.some(r => r.name.trim().toLowerCase() === name.trim().toLowerCase())) {
        throw new Error("A reward with this exact same name already exists.");
      }
      
      if (imageUrl && imageUrl.startsWith('data:image')) {
         const storageRef = ref(storage, `rewards/${id}.jpg`);
         await uploadString(storageRef, imageUrl, 'data_url');
         finalImageUrl = await getDownloadURL(storageRef);
      }
      
      const reward: Reward = {
        id, eventId, createdBy: creatorId, name, description, tokenCost, inventory, imageUrl: finalImageUrl,
        createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
      };
      
      const batch = writeBatch(firestoreDb);
      batch.set(doc(firestoreDb, 'rewards', id), reward);

      const updateId = generateId();
      batch.set(doc(firestoreDb, 'updates', updateId), {
        id: updateId, eventId, title: `New Reward: ${name}`, description: `A new reward was added! It costs ${tokenCost} TKN.`, createdAt: new Date().toISOString()
      });
      
      await batch.commit();
      return reward;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `rewards/${id}`);
      throw error;
    }
  },

  async createReward(eventId: string, creatorId: string, name: string, description: string, tokenCost: number, inventory: number, imageUrl?: string): Promise<Reward> {
    return this.addReward(eventId, creatorId, name, description, tokenCost, inventory, imageUrl);
  },

  async getRewards(eventId: string): Promise<Reward[]> {
    try {
      const q = query(collection(firestoreDb, 'rewards'), where('eventId', '==', eventId));
      const snap = await getDocs(q);
      return snap.docs.map(d => d.data() as Reward);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `rewards/${eventId}`);
      throw error;
    }
  },

  async getCreatorRewards(eventId: string) {
    try {
      const rewards = await this.getRewards(eventId);
      const q = query(collection(firestoreDb, 'redemptions'), where('eventId', '==', eventId));
      const snap = await getDocs(q);
      const allRedemptions = snap.docs.map(d => d.data() as Redemption);
      
      return rewards.map(r => {
        const claims = allRedemptions.filter(rd => rd.rewardId === r.id).length;
        return { ...r, claimsCount: claims, totalTokensSpent: claims * r.tokenCost };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `creatorRewards/${eventId}`);
      throw error;
    }
  },

  async redeemReward(eventId: string, rewardId: string, userId: string): Promise<void> {
    try {
      const rewardRef = doc(firestoreDb, 'rewards', rewardId);
      const rewardSnap = await getDoc(rewardRef);
      if (!rewardSnap.exists()) throw new Error("Reward unavailable");
      const reward = rewardSnap.data() as Reward;
      if (reward.inventory <= 0) throw new Error("Reward unavailable");

      // Calculate current user's token balance
      const txQ = query(collection(firestoreDb, 'transactions'), where('eventId', '==', eventId), where('userId', '==', userId));
      const txSnap = await getDocs(txQ);
      const tx = txSnap.docs.map(d => d.data() as TokenTransaction);
      const balance = tx.reduce((sum, t) => sum + (t.type === 'Earned' ? t.amount : -t.amount), 0);
      
      if (balance < reward.tokenCost) throw new Error("Insufficient tokens");

      const batch = writeBatch(firestoreDb);
      batch.update(rewardRef, { inventory: reward.inventory - 1 });
      
      const redId = generateId();
      batch.set(doc(firestoreDb, 'redemptions', redId), { id: redId, eventId, rewardId, userId, status: 'Redeemed', createdAt: new Date().toISOString() });
      
      const txId = generateId();
      batch.set(doc(firestoreDb, 'transactions', txId), { id: txId, eventId, userId, amount: reward.tokenCost, type: 'Spent', reason: `Redeemed: ${reward.name}`, createdAt: new Date().toISOString() });
      
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `rewards/redeem`);
      throw error;
    }
  }
};
