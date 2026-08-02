import { Mission, UserMission, Event } from '@/src/types';
import { generateId } from '@/src/lib/utils';
import { firestoreDb } from '@/src/lib/firebase';
import { collection, doc, getDoc, getDocs, setDoc, query, where, writeBatch } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '@/src/lib/firestoreErrorHandler';

export const MissionService = {
  async addMission(eventId: string, creatorId: string, title: string, description: string, tokenReward: number, isActive: boolean): Promise<Mission> {
    try {
      const q = query(collection(firestoreDb, 'missions'), where('eventId', '==', eventId));
      const snap = await getDocs(q);
      const existing = snap.docs.map(d => d.data() as Mission);
      
      if (existing.some(m => m.title.trim().toLowerCase() === title.trim().toLowerCase())) {
        throw new Error("A mission with this exact same title already exists.");
      }
      
      const mission: Mission = {
        id: generateId(),
        eventId,
        createdBy: creatorId,
        title,
        description,
        tokenReward,
        isActive,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
      const batch = writeBatch(firestoreDb);
      batch.set(doc(firestoreDb, 'missions', mission.id), mission);
      
      const updateId = generateId();
      batch.set(doc(firestoreDb, 'updates', updateId), {
        id: updateId,
        eventId,
        title: `New Mission: ${title}`,
        description: `A new mission worth ${tokenReward} TKN was added.`,
        createdAt: new Date().toISOString()
      });
      
      await batch.commit();
      return mission;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `missions`);
      throw error;
    }
  },

  async createMission(eventId: string, creatorId: string, title: string, description: string, tokenReward: number, isActive: boolean = true): Promise<Mission> {
    return this.addMission(eventId, creatorId, title, description, tokenReward, isActive);
  },

  async getMissions(eventId: string, userId?: string) {
    try {
      const q = query(collection(firestoreDb, 'missions'), where('eventId', '==', eventId));
      const snap = await getDocs(q);
      const missions = snap.docs.map(d => d.data() as Mission);
      
      if (!userId) return missions;
      
      const umQ = query(collection(firestoreDb, 'userMissions'), where('eventId', '==', eventId), where('userId', '==', userId));
      const umSnap = await getDocs(umQ);
      const userMissions = umSnap.docs.map(d => d.data() as UserMission);
      
      return missions.map(m => ({
        ...m,
        status: userMissions.some(um => um.missionId === m.id) ? 'Completed' : 'Active'
      }));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `missions/${eventId}`);
      throw error;
    }
  },

  async getCreatorMissions(eventId: string) {
    try {
      const missions = await this.getMissions(eventId);
      const umQ = query(collection(firestoreDb, 'userMissions'), where('eventId', '==', eventId));
      const umSnap = await getDocs(umQ);
      const allUserMissions = umSnap.docs.map(d => d.data() as UserMission);
      
      return missions.map(m => {
        const completions = allUserMissions.filter(um => um.missionId === m.id).length;
        return {
          ...m,
          completionsCount: completions,
          totalTokensEarned: completions * m.tokenReward
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `creatorMissions/${eventId}`);
      throw error;
    }
  },

  async completeMission(eventId: string, missionId: string, userId: string): Promise<void> {
    try {
      const eventSnap = await getDoc(doc(firestoreDb, 'events', eventId));
      if (!eventSnap.exists() || (eventSnap.data() as Event).status === 'Ended') {
        throw new Error("Event has ended");
      }

      const existingQ = query(collection(firestoreDb, 'userMissions'), where('missionId', '==', missionId), where('userId', '==', userId));
      const existingSnap = await getDocs(existingQ);
      if (!existingSnap.empty) throw new Error("Already completed");
      
      const missionSnap = await getDoc(doc(firestoreDb, 'missions', missionId));
      if (!missionSnap.exists() || !(missionSnap.data() as Mission).isActive) {
        throw new Error("Mission not active");
      }
      
      const mission = missionSnap.data() as Mission;
      const batch = writeBatch(firestoreDb);

      const umId = generateId();
      batch.set(doc(firestoreDb, 'userMissions', umId), {
        id: umId,
        eventId,
        missionId,
        userId,
        status: 'Completed',
        completedAt: new Date().toISOString()
      });
      
      const txId = generateId();
      batch.set(doc(firestoreDb, 'transactions', txId), {
        id: txId,
        eventId,
        userId,
        amount: mission.tokenReward,
        type: 'Earned',
        reason: `Completed: ${mission.title}`,
        createdAt: new Date().toISOString()
      });
      
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `userMissions/complete`);
      throw error;
    }
  }
};
