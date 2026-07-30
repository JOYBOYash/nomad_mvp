import { EventCoordinator, User, Event } from '@/src/types';
import { generateId } from '@/src/lib/utils';
import { firestoreDb, cleanPayload } from '@/src/lib/firebase';
import { collection, doc, getDoc, getDocs, setDoc, query, where, updateDoc, deleteDoc } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '@/src/lib/firestoreErrorHandler';

export const CoordinatorService = {
  async inviteCoordinator(
    eventId: string,
    inviteeEmail: string,
    permissions: EventCoordinator['permissions'],
    currentUserId: string
  ): Promise<void> {
    try {
      const eventSnap = await getDoc(doc(firestoreDb, 'events', eventId));
      if (!eventSnap.exists()) throw new Error("Event not found");
      const event = eventSnap.data() as Event;

      if (event.creatorId !== currentUserId) {
        throw new Error("Only the event creator can invite coordinators.");
      }

      // Find user by email
      const uQ = query(collection(firestoreDb, 'users'), where('email', '==', inviteeEmail));
      const uSnap = await getDocs(uQ);
      if (uSnap.empty) throw new Error("No user registered with this email address.");
      const invitee = uSnap.docs[0].data() as User;

      if (invitee.id === event.creatorId) {
        throw new Error("The event creator is already the owner of all coordination privileges.");
      }

      const id = `${invitee.id}_${eventId}`;
      const coordRef = doc(firestoreDb, 'coordinators', id);
      const coordSnap = await getDoc(coordRef);
      if (coordSnap.exists()) {
        throw new Error("This user is already a coordinator or has a pending invitation.");
      }

      const coord: EventCoordinator = {
        id,
        eventId,
        userId: invitee.id,
        permissions,
        status: 'Pending',
        invitedAt: new Date().toISOString()
      };

      await setDoc(coordRef, cleanPayload(coord));

      // Dispatch P2P Notification
      const notifId = generateId();
      await setDoc(doc(firestoreDb, 'notifications', notifId), {
        id: notifId,
        userId: invitee.id,
        type: 'Coordinator Invitation',
        title: `Coordination Request: ${event.name}`,
        description: `You have been invited to help coordinate the event "${event.name}".`,
        eventId,
        read: false,
        createdAt: new Date().toISOString()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `coordinators/${eventId}/invite`);
      throw error;
    }
  },

  async acceptCoordinatorInvitation(eventId: string, userId: string): Promise<void> {
    try {
      const id = `${userId}_${eventId}`;
      const coordRef = doc(firestoreDb, 'coordinators', id);
      const coordSnap = await getDoc(coordRef);
      if (!coordSnap.exists()) throw new Error("Coordinator invitation not found.");

      await updateDoc(coordRef, { status: 'Accepted' });

      // Notify the creator
      const eventSnap = await getDoc(doc(firestoreDb, 'events', eventId));
      if (eventSnap.exists()) {
        const event = eventSnap.data() as Event;
        const notifId = generateId();
        await setDoc(doc(firestoreDb, 'notifications', notifId), {
          id: notifId,
          userId: event.creatorId,
          type: 'System Announcement',
          title: 'Coordinator Joined! 🤝',
          description: `A user has accepted your invitation to coordinate "${event.name}".`,
          eventId,
          read: false,
          createdAt: new Date().toISOString()
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `coordinators/${eventId}/accept`);
      throw error;
    }
  },

  async declineCoordinatorInvitation(eventId: string, userId: string): Promise<void> {
    try {
      const id = `${userId}_${eventId}`;
      await deleteDoc(doc(firestoreDb, 'coordinators', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `coordinators/${eventId}/decline`);
      throw error;
    }
  },

  async removeCoordinator(eventId: string, userId: string, currentUserId: string): Promise<void> {
    try {
      const eventSnap = await getDoc(doc(firestoreDb, 'events', eventId));
      if (!eventSnap.exists()) throw new Error("Event not found");
      const event = eventSnap.data() as Event;

      if (event.creatorId !== currentUserId) {
        throw new Error("Only the event creator can remove coordinators.");
      }

      const id = `${userId}_${eventId}`;
      await deleteDoc(doc(firestoreDb, 'coordinators', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `coordinators/${eventId}/${userId}`);
      throw error;
    }
  },

  async getEventCoordinators(eventId: string): Promise<{ coordinator: EventCoordinator; user: User }[]> {
    try {
      const q = query(collection(firestoreDb, 'coordinators'), where('eventId', '==', eventId));
      const coordSnap = await getDocs(q);
      const usersSnap = await getDocs(collection(firestoreDb, 'users'));
      const allUsers = usersSnap.docs.map(d => d.data() as User);

      return coordSnap.docs.map(d => {
        const coordinator = d.data() as EventCoordinator;
        const user = allUsers.find(u => u.id === coordinator.userId) || {
          id: coordinator.userId,
          name: 'Unknown Coordinator',
          email: '',
          avatarUrl: `https://api.dicebear.com/9.x/initials/svg?seed=Coord`,
          createdAt: ''
        };
        return { coordinator, user };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `coordinators/event/${eventId}`);
      throw error;
    }
  },

  async getUserCoordinatedEvents(userId: string): Promise<Event[]> {
    try {
      const q = query(collection(firestoreDb, 'coordinators'), where('userId', '==', userId), where('status', '==', 'Accepted'));
      const snap = await getDocs(q);
      if (snap.empty) return [];

      const eventIds = snap.docs.map(d => d.data().eventId);
      const allEventsSnap = await getDocs(collection(firestoreDb, 'events'));
      const allEvents = allEventsSnap.docs.map(d => d.data() as Event);

      return allEvents.filter(e => eventIds.includes(e.id));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `coordinators/user/${userId}`);
      throw error;
    }
  },

  async updateCoordinatorPermissions(
    eventId: string,
    coordinatorId: string,
    permissions: EventCoordinator['permissions']
  ): Promise<void> {
    try {
      const ref = doc(firestoreDb, 'coordinators', coordinatorId);
      await updateDoc(ref, { permissions });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `coordinators/${coordinatorId}`);
      throw error;
    }
  },

  async hasPermission(eventId: string, userId: string, permission: keyof EventCoordinator['permissions']): Promise<boolean> {
    try {
      // Creator has all permissions
      const eventSnap = await getDoc(doc(firestoreDb, 'events', eventId));
      if (!eventSnap.exists()) return false;
      const event = eventSnap.data() as Event;
      if (event.creatorId === userId) return true;

      const id = `${userId}_${eventId}`;
      const coordSnap = await getDoc(doc(firestoreDb, 'coordinators', id));
      if (!coordSnap.exists()) return false;

      const coord = coordSnap.data() as EventCoordinator;
      if (coord.status !== 'Accepted') return false;

      return !!coord.permissions[permission];
    } catch (error) {
      console.error("Permission check failed:", error);
      return false;
    }
  }
};
