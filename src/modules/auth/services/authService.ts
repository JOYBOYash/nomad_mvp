import { User } from '@/src/types';
import { generateId } from '@/src/lib/utils';
import { firestoreDb } from '@/src/lib/firebase';
import { collection, doc, getDocs, setDoc, query, where, updateDoc } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '@/src/lib/firestoreErrorHandler';

export const AuthenticationService = {
  async loginOrCreateUser(email: string, name: string, avatarUrl?: string): Promise<User> {
    const colName = 'users';
    try {
      const q = query(collection(firestoreDb, colName), where('email', '==', email));
      const snap = await getDocs(q);
      
      if (!snap.empty) {
        const docSnap = snap.docs[0];
        const user = docSnap.data() as User;
        if (avatarUrl && !user.avatarUrl.includes("dicebear") && user.avatarUrl !== avatarUrl) {
          const updated = { avatarUrl, name };
          await updateDoc(docSnap.ref, updated);
          return { ...user, ...updated };
        }
        return user;
      } else {
        const id = generateId();
        const user: User = {
          id,
          name,
          email,
          avatarUrl: avatarUrl || `https://api.dicebear.com/9.x/avataaars/svg?seed=${name}`,
          createdAt: new Date().toISOString(),
          username: email.split('@')[0],
          bio: 'Adventurer exploring events on NOMAD.',
          isOpenToCoordinate: false,
          followersCount: 0,
          followingCount: 0,
          preferredLocations: []
        };
        await setDoc(doc(firestoreDb, colName, id), user);
        return user;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${colName}/login`);
      throw error;
    }
  }
};
