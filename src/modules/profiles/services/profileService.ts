import { User, Event, EventParticipant, UserMission, ParticipationBadge } from '@/src/types';
import { firestoreDb } from '@/src/lib/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { UserService } from '../../users/services/userService';
import { handleFirestoreError, OperationType } from '@/src/lib/firestoreErrorHandler';

export const ProfileService = {
  async getParticipantStats(userId: string) {
    try {
      const participantsSnap = await getDocs(query(collection(firestoreDb, 'participants'), where('userId', '==', userId)));
      const eventsSnap = await getDocs(query(collection(firestoreDb, 'events'), where('creatorId', '==', userId)));
      const missionsSnap = await getDocs(query(collection(firestoreDb, 'userMissions'), where('userId', '==', userId)));
      const badgesSnap = await getDocs(query(collection(firestoreDb, 'badges'), where('userId', '==', userId)));
      
      return {
        joinedCount: participantsSnap.size,
        createdCount: eventsSnap.size,
        missionsCompleted: missionsSnap.size,
        badgesCount: badgesSnap.size
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `profiles/${userId}/stats`);
      throw error;
    }
  },

  async updateProfile(userId: string, updates: Partial<User>): Promise<User> {
    return UserService.updateProfile(userId, updates);
  }
};
