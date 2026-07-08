import { TokenTransaction } from '@/src/types';
import { firestoreDb } from '@/src/lib/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '@/src/lib/firestoreErrorHandler';

export const WalletService = {
  async getWallet(eventId: string, userId: string) {
    try {
      const q = query(collection(firestoreDb, 'transactions'), where('eventId', '==', eventId), where('userId', '==', userId));
      const snap = await getDocs(q);
      const tx = snap.docs.map(d => d.data() as TokenTransaction);
      
      tx.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      const balance = tx.reduce((sum, t) => sum + (t.type === 'Earned' ? t.amount : -t.amount), 0);
      
      return { balance, transactions: tx };
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `transactions/${eventId}/${userId}`);
      throw error;
    }
  }
};
