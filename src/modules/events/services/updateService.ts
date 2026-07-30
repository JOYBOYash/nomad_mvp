import { EventUpdate, UpdateType, Notification } from '@/src/types';
import { generateId } from '@/src/lib/utils';
import { firestoreDb, cleanPayload } from '@/src/lib/firebase';
import { collection, doc, getDocs, setDoc, query, where, writeBatch } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '@/src/lib/firestoreErrorHandler';

export const UpdateService = {
  async publishEventUpdate(
    eventId: string,
    title: string,
    description: string,
    type: UpdateType,
    publishedBy: string
  ): Promise<EventUpdate> {
    const id = generateId();
    try {
      const update: EventUpdate = {
        id,
        eventId,
        title,
        description,
        type,
        publishedBy,
        createdAt: new Date().toISOString()
      };

      // Store event update
      await setDoc(doc(firestoreDb, 'updates', id), cleanPayload(update));

      // Fetch all participants of this event to notify them
      const pQ = query(collection(firestoreDb, 'participants'), where('eventId', '==', eventId));
      const pSnap = await getDocs(pQ);
      
      const batch = writeBatch(firestoreDb);
      pSnap.docs.forEach(docSnap => {
        const pData = docSnap.data();
        const participantUserId = pData.userId;
        
        // Don't notify the publisher themselves
        if (participantUserId !== publishedBy) {
          const notifId = generateId();
          const notif: Notification = {
            id: notifId,
            userId: participantUserId,
            type: 'Event Update',
            title: `[${type}] ${title}`,
            description: description,
            eventId,
            read: false,
            createdAt: new Date().toISOString()
          };
          batch.set(doc(firestoreDb, 'notifications', notifId), cleanPayload(notif));
        }
      });
      
      await batch.commit();
      return update;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `updates/${id}`);
      throw error;
    }
  }
};
