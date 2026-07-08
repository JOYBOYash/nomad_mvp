import { TokenTransaction, User } from '@/src/types';
import { firestoreDb } from '@/src/lib/firebase';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '@/src/lib/firestoreErrorHandler';

export const LeaderboardService = {
  async getLeaderboard(eventId: string) {
    try {
      const txQ = query(collection(firestoreDb, 'transactions'), where('eventId', '==', eventId), where('type', '==', 'Earned'));
      const txSnap = await getDocs(txQ);
      const txs = txSnap.docs.map(d => d.data() as TokenTransaction);

      const uSnap = await getDocs(collection(firestoreDb, 'users'));
      const users = uSnap.docs.map(d => d.data() as User);
      
      const sums: Record<string, number> = {};
      txs.forEach(t => { sums[t.userId] = (sums[t.userId] ?? 0) + t.amount; });
      
      return Object.entries(sums)
        .map(([userId, score]) => ({
          userId,
          name: users.find(u => u.id === userId)?.name || 'Unknown',
          score
        }))
        .sort((a, b) => b.score - a.score)
        .map((user, index) => ({ ...user, rank: index + 1 }));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `leaderboard/${eventId}`);
      throw error;
    }
  }
};
