import { EventRegistration, RegistrationType, RegistrationStatus, PaymentStatus, User, Event } from '@/src/types';
import { generateId } from '@/src/lib/utils';
import { firestoreDb, cleanPayload } from '@/src/lib/firebase';
import { collection, doc, getDoc, getDocs, setDoc, query, where, updateDoc, deleteDoc } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '@/src/lib/firestoreErrorHandler';

export const RegistrationService = {
  async createRegistration(
    userId: string,
    eventId: string,
    registrationType: RegistrationType,
    paymentStatus: PaymentStatus,
    referralSource?: string,
    teamId?: string,
    discountCodeUsed?: string,
    soloPrice?: number,
    teamPrice?: number,
    currency?: string,
    paymentReference?: string
  ): Promise<EventRegistration> {
    const id = generateId();
    try {
      // Check if registration already exists
      const existingQ = query(
        collection(firestoreDb, 'registrations'), 
        where('eventId', '==', eventId), 
        where('userId', '==', userId)
      );
      const existingSnap = await getDocs(existingQ);
      if (!existingSnap.empty) {
        throw new Error("You are already registered or have a pending registration for this event.");
      }

      // Check event capacity and registration deadline
      const eventSnap = await getDoc(doc(firestoreDb, 'events', eventId));
      if (!eventSnap.exists()) throw new Error("Event not found");
      const event = eventSnap.data() as Event;

      if (event.registrationDeadline) {
        const deadline = new Date(event.registrationDeadline).getTime();
        if (Date.now() > deadline) {
          throw new Error("The registration deadline for this event has passed.");
        }
      }

      if (event.maxSeats) {
        const currentRegsQ = query(
          collection(firestoreDb, 'registrations'),
          where('eventId', '==', eventId),
          where('status', '==', 'Approved')
        );
        const currentRegsSnap = await getDocs(currentRegsQ);
        if (currentRegsSnap.size >= event.maxSeats) {
          throw new Error("This event is fully booked. Registration is now closed.");
        }
      }

      const initialStatus: RegistrationStatus = event.registrationApprovalRequired ? 'Pending' : 'Approved';

      const reg: EventRegistration = {
        id,
        userId,
        eventId,
        registrationType,
        status: initialStatus,
        paymentStatus,
        referralSource,
        teamId,
        soloPrice,
        teamPrice,
        currency: currency || 'USD',
        paymentReference,
        discountCodeUsed,
        createdAt: new Date().toISOString()
      };

      await setDoc(doc(firestoreDb, 'registrations', id), cleanPayload(reg));

      // If approved, automatically add user as a participant to keep eventService.hasJoined working
      if (initialStatus === 'Approved') {
        const partId = generateId();
        await setDoc(doc(firestoreDb, 'participants', partId), {
          id: partId,
          eventId,
          userId,
          joinedAt: new Date().toISOString()
        });
      }

      // Track referral conversion if referralSource exists
      if (referralSource) {
        // Find referral info for this event and referral code
        const refQ = query(
          collection(firestoreDb, 'userReferrals'),
          where('eventId', '==', eventId),
          where('referralCode', '==', referralSource)
        );
        const refSnap = await getDocs(refQ);
        if (!refSnap.empty) {
          const refDoc = refSnap.docs[0];
          const refData = refDoc.data();
          await updateDoc(doc(firestoreDb, 'userReferrals', refDoc.id), {
            conversionsCount: (refData.conversionsCount || 0) + 1
          });

          // Dispatch notification to referrer about successful referral
          const notifId = generateId();
          await setDoc(doc(firestoreDb, 'notifications', notifId), {
            id: notifId,
            userId: refData.userId,
            type: 'Referral Reward',
            title: 'Successful Referral!',
            description: `Someone registered using your link. Your total conversions for this event is now ${refData.conversionsCount + 1}!`,
            eventId,
            read: false,
            createdAt: new Date().toISOString()
          });
        }
      }

      return reg;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `registrations/${id}`);
      throw error;
    }
  },

  async getRegistration(id: string): Promise<EventRegistration | null> {
    try {
      const snap = await getDoc(doc(firestoreDb, 'registrations', id));
      return snap.exists() ? (snap.data() as EventRegistration) : null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `registrations/${id}`);
      throw error;
    }
  },

  async getUserRegistrations(userId: string): Promise<EventRegistration[]> {
    try {
      const q = query(collection(firestoreDb, 'registrations'), where('userId', '==', userId));
      const snap = await getDocs(q);
      return snap.docs.map(d => d.data() as EventRegistration);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `registrations/user/${userId}`);
      throw error;
    }
  },

  async getEventRegistrations(eventId: string): Promise<{ registration: EventRegistration; user: User }[]> {
    try {
      const q = query(collection(firestoreDb, 'registrations'), where('eventId', '==', eventId));
      const regSnap = await getDocs(q);
      const userSnap = await getDocs(collection(firestoreDb, 'users'));
      const allUsers = userSnap.docs.map(d => d.data() as User);

      return regSnap.docs.map(d => {
        const registration = d.data() as EventRegistration;
        const user = allUsers.find(u => u.id === registration.userId) || {
          id: registration.userId,
          name: 'Unknown Attendee',
          email: '',
          avatarUrl: `https://api.dicebear.com/9.x/initials/svg?seed=U`,
          createdAt: ''
        };
        return { registration, user };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `registrations/event/${eventId}`);
      throw error;
    }
  },

  async updateRegistrationStatus(registrationId: string, status: RegistrationStatus, coordinatorId: string, reason?: string): Promise<void> {
    try {
      const regRef = doc(firestoreDb, 'registrations', registrationId);
      const regSnap = await getDoc(regRef);
      if (!regSnap.exists()) throw new Error("Registration not found");
      const reg = regSnap.data() as EventRegistration;

      await updateDoc(regRef, { status });

      if (status === 'Approved') {
        // Add to participants if approved
        const partQ = query(
          collection(firestoreDb, 'participants'), 
          where('eventId', '==', reg.eventId), 
          where('userId', '==', reg.userId)
        );
        const partSnap = await getDocs(partQ);
        if (partSnap.empty) {
          const partId = generateId();
          await setDoc(doc(firestoreDb, 'participants', partId), {
            id: partId,
            eventId: reg.eventId,
            userId: reg.userId,
            joinedAt: new Date().toISOString()
          });
        }

        // Notify user
        const notifId = generateId();
        await setDoc(doc(firestoreDb, 'notifications', notifId), {
          id: notifId,
          userId: reg.userId,
          type: 'Registration Approved',
          title: 'Registration Approved! 🎉',
          description: `Your registration for the event has been approved by the organizers.`,
          eventId: reg.eventId,
          read: false,
          createdAt: new Date().toISOString()
        });
      } else if (status === 'Rejected') {
        // Remove from participants if previously joined
        const partQ = query(
          collection(firestoreDb, 'participants'), 
          where('eventId', '==', reg.eventId), 
          where('userId', '==', reg.userId)
        );
        const partSnap = await getDocs(partQ);
        if (!partSnap.empty) {
          await deleteDoc(doc(firestoreDb, 'participants', partSnap.docs[0].id));
        }

        // Notify user
        const notifId = generateId();
        await setDoc(doc(firestoreDb, 'notifications', notifId), {
          id: notifId,
          userId: reg.userId,
          type: 'Registration Rejected',
          title: 'Registration Declined',
          description: `Your registration was declined. Reason: ${reason || 'Not specified.'}`,
          eventId: reg.eventId,
          read: false,
          createdAt: new Date().toISOString()
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `registrations/${registrationId}/status`);
      throw error;
    }
  },

  async cancelRegistration(registrationId: string, userId: string): Promise<void> {
    try {
      const regRef = doc(firestoreDb, 'registrations', registrationId);
      const regSnap = await getDoc(regRef);
      if (!regSnap.exists()) throw new Error("Registration not found");
      const reg = regSnap.data() as EventRegistration;

      if (reg.userId !== userId) throw new Error("Unauthorized");

      await updateDoc(regRef, { status: 'Cancelled', paymentStatus: reg.paymentStatus === 'Paid' ? 'Refunded' : reg.paymentStatus });

      // Remove from participants
      const partQ = query(
        collection(firestoreDb, 'participants'), 
        where('eventId', '==', reg.eventId), 
        where('userId', '==', reg.userId)
      );
      const partSnap = await getDocs(partQ);
      if (!partSnap.empty) {
        await deleteDoc(doc(firestoreDb, 'participants', partSnap.docs[0].id));
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `registrations/${registrationId}/cancel`);
      throw error;
    }
  }
};
