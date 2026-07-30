import { User } from '@/src/types';
import { firestoreDb, cleanPayload } from '@/src/lib/firebase';
import { collection, doc, getDoc, getDocs, updateDoc } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '@/src/lib/firestoreErrorHandler';

export const UserService = {
  async getDevUsers(): Promise<User[]> {
    const colName = 'users';
    try {
      const snap = await getDocs(collection(firestoreDb, colName));
      return snap.docs.map(d => d.data() as User);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, colName);
      throw error;
    }
  },

  async getUserById(userId: string): Promise<User | null> {
    const colName = 'users';
    try {
      const docRef = doc(firestoreDb, colName, userId);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        return snap.data() as User;
      }
      return null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `${colName}/${userId}`);
      throw error;
    }
  },

  async updateProfile(userId: string, updates: Partial<User>): Promise<User> {
    const colName = 'users';
    try {
      const docRef = doc(firestoreDb, colName, userId);
      await updateDoc(docRef, cleanPayload(updates));
      const snap = await getDoc(docRef);
      return snap.data() as User;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `${colName}/${userId}`);
      throw error;
    }
  }
};
