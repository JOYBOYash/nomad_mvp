import { ParticipationBadge, Event } from '@/src/types';
import { generateId } from '@/src/lib/utils';
import { firestoreDb, storage } from '@/src/lib/firebase';
import { collection, doc, getDoc, getDocs, setDoc, query, where, updateDoc, writeBatch } from 'firebase/firestore';
import { ref, uploadString, getDownloadURL } from 'firebase/storage';
import { handleFirestoreError, OperationType } from '@/src/lib/firestoreErrorHandler';

export const BadgeService = {
  async getBadgeTemplates(eventId: string) {
    try {
      const q = query(collection(firestoreDb, 'badgeTemplates'), where('eventId', '==', eventId));
      const snap = await getDocs(q);
      let templates = snap.docs.map(d => d.data() as any);
      
      if (templates.length === 0) {
        const batch = writeBatch(firestoreDb);
        const newTemplates = [
          { id: generateId(), eventId, name: 'Participant', tier: 'Participation', description: 'Awarded to all participants', imageUrl: `https://api.dicebear.com/9.x/shapes/svg?seed=Participant-${eventId}` },
          { id: generateId(), eventId, name: 'Champion', tier: 'Top 1', description: 'Awarded to the 1st place winner', imageUrl: `https://api.dicebear.com/9.x/shapes/svg?seed=Champion-${eventId}` },
          { id: generateId(), eventId, name: 'Pro', tier: 'Top 2-5', description: 'Awarded to ranks 2 through 5', imageUrl: `https://api.dicebear.com/9.x/shapes/svg?seed=Pro-${eventId}` }
        ];
        newTemplates.forEach(t => batch.set(doc(firestoreDb, 'badgeTemplates', t.id), t));
        await batch.commit();
        templates = newTemplates;
      }
      
      templates.forEach(t => {
        if (!t.imageUrl) t.imageUrl = `https://api.dicebear.com/9.x/shapes/svg?seed=${t.name}-${eventId}`;
      });
      return templates;
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `badgeTemplates/${eventId}`);
      throw error;
    }
  },

  async updateBadgeTemplate(templateId: string, name: string, description: string, imageUrl?: string) {
    try {
      const updateData: any = { name, description };
      if (imageUrl) {
        if (imageUrl.startsWith('data:image')) {
           const storageRef = ref(storage, `badges/${templateId}.jpg`);
           await uploadString(storageRef, imageUrl, 'data_url');
           updateData.imageUrl = await getDownloadURL(storageRef);
        } else {
           updateData.imageUrl = imageUrl;
        }
      }
      await updateDoc(doc(firestoreDb, 'badgeTemplates', templateId), updateData);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `badgeTemplates/${templateId}`);
      throw error;
    }
  },

  async addCustomBadgeTemplate(eventId: string, name: string, description: string, imageUrl: string) {
    try {
      const q = query(collection(firestoreDb, 'badgeTemplates'), where('eventId', '==', eventId));
      const snap = await getDocs(q);
      const existing = snap.docs.map(d => d.data());
      if (existing.some(b => b.name.trim().toLowerCase() === name.trim().toLowerCase())) {
        throw new Error("A badge with this exact title already exists.");
      }
      
      const id = generateId();
      let finalImageUrl = imageUrl || `https://api.dicebear.com/9.x/shapes/svg?seed=${name}-${eventId}`;
      if (imageUrl && imageUrl.startsWith('data:image')) {
         const storageRef = ref(storage, `badges/${id}.jpg`);
         await uploadString(storageRef, imageUrl, 'data_url');
         finalImageUrl = await getDownloadURL(storageRef);
      }

      const template = { id, eventId, name, tier: 'Custom', description, imageUrl: finalImageUrl };
      await setDoc(doc(firestoreDb, 'badgeTemplates', id), template);
      return template;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `badgeTemplates`);
      throw error;
    }
  },

  async getBadges(userId: string) {
    try {
      const q = query(collection(firestoreDb, 'badges'), where('userId', '==', userId));
      const snap = await getDocs(q);
      const badges = snap.docs.map(d => d.data() as ParticipationBadge);
      
      const eventsSnap = await getDocs(collection(firestoreDb, 'events'));
      const events = eventsSnap.docs.map(d => d.data() as Event);
      
      return badges.map(b => {
        const event = events.find(e => e.id === b.eventId);
        return { ...b, eventName: event?.name || 'Local Event' };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `badges/${userId}`);
      throw error;
    }
  },
  
  async getEventBadge(eventId: string, userId: string) {
    try {
      const q = query(collection(firestoreDb, 'badges'), where('eventId', '==', eventId), where('userId', '==', userId));
      const snap = await getDocs(q);
      return snap.empty ? undefined : (snap.docs[0].data() as ParticipationBadge);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `badges/${eventId}/${userId}`);
      throw error;
    }
  }
};
