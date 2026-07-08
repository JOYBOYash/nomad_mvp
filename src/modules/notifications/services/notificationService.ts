import { Notification, NotificationType } from '@/src/types';
import { generateId } from '@/src/lib/utils';
import { firestoreDb } from '@/src/lib/firebase';
import { collection, doc, getDocs, setDoc, query, where, updateDoc } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '@/src/lib/firestoreErrorHandler';

export const NotificationService = {
  async sendNotification(userId: string, type: NotificationType, title: string, description: string, eventId?: string): Promise<Notification> {
    const id = generateId();
    try {
      const notification: Notification = {
        id,
        userId,
        type,
        title,
        description,
        eventId,
        read: false,
        createdAt: new Date().toISOString()
      };
      
      await setDoc(doc(firestoreDb, 'notifications', id), notification);
      return notification;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `notifications/${id}`);
      throw error;
    }
  },

  async getNotifications(userId: string): Promise<Notification[]> {
    try {
      const q = query(collection(firestoreDb, 'notifications'), where('userId', '==', userId));
      const snap = await getDocs(q);
      const list = snap.docs.map(d => d.data() as Notification);
      return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `notifications/${userId}`);
      throw error;
    }
  },

  async markAsRead(notificationId: string): Promise<void> {
    try {
      const ref = doc(firestoreDb, 'notifications', notificationId);
      await updateDoc(ref, { read: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `notifications/${notificationId}`);
      throw error;
    }
  }
};
