import { TimelineItem, TimelineItemType, User } from '@/src/types';
import { generateId } from '@/src/lib/utils';
import { firestoreDb, cleanPayload } from '@/src/lib/firebase';
import { collection, doc, getDoc, getDocs, setDoc, query, where, updateDoc, deleteDoc } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '@/src/lib/firestoreErrorHandler';

export const TimelineService = {
  async createTimelineItem(
    eventId: string,
    type: TimelineItemType,
    title: string,
    description: string,
    location: string,
    startTime: string,
    endTime: string,
    coordinatorId?: string
  ): Promise<TimelineItem> {
    const id = generateId();
    try {
      const item: TimelineItem = {
        id,
        eventId,
        type,
        title,
        description,
        location,
        startTime,
        endTime,
        coordinatorId
      };

      await setDoc(doc(firestoreDb, 'timeline', id), cleanPayload(item));
      return item;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `timeline/${id}`);
      throw error;
    }
  },

  async updateTimelineItem(id: string, updates: Partial<TimelineItem>): Promise<void> {
    try {
      const ref = doc(firestoreDb, 'timeline', id);
      await updateDoc(ref, cleanPayload(updates));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `timeline/${id}`);
      throw error;
    }
  },

  async deleteTimelineItem(id: string): Promise<void> {
    try {
      await deleteDoc(doc(firestoreDb, 'timeline', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `timeline/${id}`);
      throw error;
    }
  },

  async getEventTimeline(eventId: string): Promise<TimelineItem[]> {
    try {
      const q = query(collection(firestoreDb, 'timeline'), where('eventId', '==', eventId));
      const snap = await getDocs(q);
      const items = snap.docs.map(d => d.data() as TimelineItem);
      
      // Sort chronologically
      return items.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `timeline/event/${eventId}`);
      throw error;
    }
  }
};
