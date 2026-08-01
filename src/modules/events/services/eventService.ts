import { Event, EventParticipant, TokenTransaction, UserMission, ParticipationBadge, EventStatus, User } from '@/src/types';
import { generateId } from '@/src/lib/utils';
import { firestoreDb, storage, cleanPayload, auth } from '@/src/lib/firebase';
import { collection, doc, getDoc, getDocs, setDoc, query, where, updateDoc, writeBatch, deleteDoc, onSnapshot } from 'firebase/firestore';
import { ref, uploadString, getDownloadURL } from 'firebase/storage';
import { handleFirestoreError, OperationType } from '@/src/lib/firestoreErrorHandler';

export const EventService = {
  async getEvents(): Promise<Event[]> {
    const colName = 'events';
    try {
      const snap = await getDocs(collection(firestoreDb, colName));
      const events = snap.docs.map(d => d.data() as Event);
      const batch = writeBatch(firestoreDb);
      let modified = false;
      const currentUserId = auth?.currentUser?.uid;

      // Auto-expire events that have passed their end dates
      for (const e of events) {
        if (e.status === 'Draft' || e.status === 'Canceled' || e.status === 'Ended') continue;
        const end = new Date(e.endDate).getTime();
        
        if (Date.now() > end + 86400000) {
          e.status = 'Ended';
          e.updatedAt = new Date().toISOString();
          
          // Only the creator has write permission to change event details in Firestore
          if (currentUserId && e.creatorId === currentUserId) {
            batch.update(doc(firestoreDb, colName, e.id), { status: 'Ended', updatedAt: e.updatedAt });
            
            const updateDocId = generateId();
            batch.set(doc(firestoreDb, 'updates', updateDocId), {
              id: updateDocId,
              eventId: e.id,
              title: `Event Status Updated: Ended`,
              description: `The event has concluded automatically based on the end date.`,
              createdAt: new Date().toISOString()
            });
            modified = true;
          }
        }
      }
      
      if (modified) {
        await batch.commit();
      }
      return events;
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, colName);
      throw error;
    }
  },

  async getEvent(id: string): Promise<Event | undefined> {
    try {
      const snap = await getDoc(doc(firestoreDb, 'events', id));
      if (snap.exists()) return snap.data() as Event;
      return undefined;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `events/${id}`);
      throw error;
    }
  },

  async createEvent(
    creatorId: string, name: string, description: string, startDate: string, endDate: string,
    imageUrl?: string, category?: string, tags?: string[], locationAddress?: string,
    lat?: number, lng?: number, organizationId?: string, status: EventStatus = 'Upcoming',
    extraSettings?: Partial<Event>
  ): Promise<Event> {
    const id = generateId();
    let finalImageUrl = imageUrl;
    
    try {
      if (imageUrl && imageUrl.startsWith('data:image') && storage) {
        try {
          const storageRef = ref(storage, `events/${id}.jpg`);
          
          // Promise race to enforce a 3-second timeout limit on storage uploads
          const uploadPromise = uploadString(storageRef, imageUrl, 'data_url').then(() => getDownloadURL(storageRef));
          const timeoutPromise = new Promise<string>((_, reject) => 
            setTimeout(() => reject(new Error("Storage upload timed out")), 3000)
          );
          
          finalImageUrl = await Promise.race([uploadPromise, timeoutPromise]);
        } catch (storageError) {
          console.warn("Firebase storage upload failed or timed out. Falling back to compressed inline image data:", storageError);
          finalImageUrl = imageUrl; // fallback directly to compressed inline base64 data
        }
      }

      const event: Event = {
        id, creatorId, name, description, startDate, endDate, status, imageUrl: finalImageUrl,
        category, tags: tags || [], locationAddress, lat, lng, organizationId,
        createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
        ...extraSettings
      };
      
      await setDoc(doc(firestoreDb, 'events', id), cleanPayload(event));

      const templates = [
        { id: generateId(), eventId: id, name: 'Participant', tier: 'Participation', description: 'Awarded to all participants', imageUrl: `https://api.dicebear.com/9.x/shapes/svg?seed=Participant-${id}` },
        { id: generateId(), eventId: id, name: 'Champion', tier: 'Top 1', description: 'Awarded to the 1st place winner', imageUrl: `https://api.dicebear.com/9.x/shapes/svg?seed=Champion-${id}` },
        { id: generateId(), eventId: id, name: 'Pro', tier: 'Top 2-5', description: 'Awarded to ranks 2 through 5', imageUrl: `https://api.dicebear.com/9.x/shapes/svg?seed=Pro-${id}` }
      ];
      
      const batch = writeBatch(firestoreDb);
      templates.forEach(t => {
        batch.set(doc(firestoreDb, 'badgeTemplates', t.id), t);
      });
      await batch.commit();

      return event;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `events/${id}`);
      throw error;
    }
  },

  subscribeToEvent(id: string, callback: (event: Event | null) => void): () => void {
    const unsub = onSnapshot(doc(firestoreDb, 'events', id), (snapshot) => {
      if (snapshot.exists()) {
        callback(snapshot.data() as Event);
      } else {
        callback(null);
      }
    }, (error) => {
      console.warn("Realtime event subscription error:", error);
    });
    return unsub;
  },

  subscribeToEvents(callback: (events: Event[]) => void): () => void {
    const unsub = onSnapshot(collection(firestoreDb, 'events'), (snapshot) => {
      const events = snapshot.docs.map(d => d.data() as Event);
      callback(events);
    }, (error) => {
      console.warn("Realtime events list subscription error:", error);
    });
    return unsub;
  },

  async updateEventDetails(eventId: string, currentUserId: string, updates: Partial<Event>): Promise<Event> {
    try {
      const eventRef = doc(firestoreDb, 'events', eventId);
      const snap = await getDoc(eventRef);
      if (!snap.exists()) throw new Error("Event not found");
      const event = snap.data() as Event;
      
      if (event.creatorId !== currentUserId) throw new Error("Unauthorized");
      
      let finalUpdates = { ...updates };

      // Handle image upload if a new data URL is provided
      if (updates.imageUrl && updates.imageUrl.startsWith('data:image') && storage) {
        try {
          const storageRef = ref(storage, `events/${eventId}_${Date.now()}.jpg`);
          const uploadPromise = uploadString(storageRef, updates.imageUrl, 'data_url').then(() => getDownloadURL(storageRef));
          const timeoutPromise = new Promise<string>((_, reject) => 
            setTimeout(() => reject(new Error("Storage upload timed out")), 3000)
          );
          finalUpdates.imageUrl = await Promise.race([uploadPromise, timeoutPromise]);
        } catch (storageError) {
          console.warn("Storage upload failed or timed out during update, using inline payload:", storageError);
        }
      }

      const updatedData = { ...finalUpdates, updatedAt: new Date().toISOString() };
      await updateDoc(eventRef, cleanPayload(updatedData));
      
      return { ...event, ...updatedData };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `events/${eventId}`);
      throw error;
    }
  },

  async getEventOverviewStats(eventId: string) {
    try {
      const partsSnap = await getDocs(query(collection(firestoreDb, 'participants'), where('eventId', '==', eventId)));
      const earnedTxSnap = await getDocs(query(collection(firestoreDb, 'transactions'), where('eventId', '==', eventId), where('type', '==', 'Earned')));
      const missionsSnap = await getDocs(query(collection(firestoreDb, 'userMissions'), where('eventId', '==', eventId)));
      
      const totalTokensEarned = earnedTxSnap.docs.reduce((acc, t) => acc + (t.data().amount || 0), 0);
      return {
        participantsCount: partsSnap.size,
        totalTokensEarned,
        missionsCompletedCount: missionsSnap.size
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `events/${eventId}/stats`);
      throw error;
    }
  },

  async setEventStatus(eventId: string, status: EventStatus, currentUserId: string): Promise<Event> {
    try {
      const eventRef = doc(firestoreDb, 'events', eventId);
      const snap = await getDoc(eventRef);
      if (!snap.exists()) throw new Error("Event not found");
      const event = snap.data() as Event;
      
      if (event.creatorId !== currentUserId) throw new Error("Unauthorized");
      
      event.status = status;
      event.updatedAt = new Date().toISOString();

      const batch = writeBatch(firestoreDb);
      batch.update(eventRef, { status: event.status, updatedAt: event.updatedAt });

      const updateDocId = generateId();
      batch.set(doc(firestoreDb, 'updates', updateDocId), { id: updateDocId, eventId, title: `Event Status Updated: ${status}`, description: `The event is now in ${status} phase.`, createdAt: new Date().toISOString() });

      if (status === 'Ended') {
        const participantsSnap = await getDocs(query(collection(firestoreDb, 'participants'), where('eventId', '==', eventId)));
        const txsSnap = await getDocs(query(collection(firestoreDb, 'transactions'), where('eventId', '==', eventId), where('type', '==', 'Earned')));
        const templatesSnap = await getDocs(query(collection(firestoreDb, 'badgeTemplates'), where('eventId', '==', eventId)));
        const existingBadgesSnap = await getDocs(query(collection(firestoreDb, 'badges'), where('eventId', '==', eventId)));

        const participants = participantsSnap.docs.map(d => d.data() as EventParticipant);
        const txs = txsSnap.docs.map(d => d.data() as TokenTransaction);
        const templates = templatesSnap.docs.map(d => d.data());
        const existingBadges = existingBadgesSnap.docs.map(d => d.data() as ParticipationBadge);

        const sums: Record<string, number> = {};
        txs.forEach(t => { sums[t.userId] = (sums[t.userId] ?? 0) + t.amount; });
        
        const leaderboard = Object.entries(sums)
          .map(([userId, score]) => ({ userId, score }))
          .sort((a, b) => b.score - a.score)
          .map((u, i) => ({ ...u, rank: i + 1 }));

        const userMissionsSnap = await getDocs(query(collection(firestoreDb, 'userMissions'), where('eventId', '==', eventId)));
        const userMissions = userMissionsSnap.docs.map(d => d.data() as UserMission);
          
        for (const p of participants) {
          const lbEntry = leaderboard.find(l => l.userId === p.userId);
          const rank = lbEntry ? lbEntry.rank : 9999;
          const completedMissionsCount = userMissions.filter(um => um.userId === p.userId).length;
          
          const awardBadge = (tpl: any) => {
            if (!tpl) return;
            if (!existingBadges.find(b => b.userId === p.userId && b.badgeTitle === tpl.name)) {
               const bId = generateId();
               const badgeData = {
                  id: bId, eventId, userId: p.userId, badgeTitle: tpl.name,
                  issueDate: new Date().toISOString(), confirmationText: tpl.description,
                  imageUrl: tpl.imageUrl || `https://api.dicebear.com/9.x/shapes/svg?seed=${tpl.name}-${eventId}`
               };
               batch.set(doc(firestoreDb, 'badges', bId), badgeData);
               existingBadges.push(badgeData);
            }
          };

          if (completedMissionsCount > 0) {
             awardBadge(templates.find(t => t.tier === 'Participation'));
             if (rank === 1) awardBadge(templates.find(t => t.tier === 'Top 1'));
             if (rank >= 2 && rank <= 5) awardBadge(templates.find(t => t.tier === 'Top 2-5'));
          }
        }
      }
      
      await batch.commit();
      return event;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `events/${eventId}/status`);
      throw error;
    }
  },

  async toggleBookmark(eventId: string, userId: string): Promise<boolean> {
    try {
      const q = query(collection(firestoreDb, 'bookmarks'), where('eventId', '==', eventId), where('userId', '==', userId));
      const snap = await getDocs(q);
      if (!snap.empty) {
        await deleteDoc(doc(firestoreDb, 'bookmarks', snap.docs[0].id));
        return false;
      } else {
        const id = generateId();
        await setDoc(doc(firestoreDb, 'bookmarks', id), { id, eventId, userId, createdAt: new Date().toISOString() });
        return true;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `bookmarks/${eventId}`);
      throw error;
    }
  },

  async isBookmarked(eventId: string, userId: string): Promise<boolean> {
    try {
      const q = query(collection(firestoreDb, 'bookmarks'), where('eventId', '==', eventId), where('userId', '==', userId));
      const snap = await getDocs(q);
      return !snap.empty;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `bookmarks/${eventId}/${userId}`);
      throw error;
    }
  },

  async getBookmarkedEvents(userId: string): Promise<Event[]> {
    try {
      const q = query(collection(firestoreDb, 'bookmarks'), where('userId', '==', userId));
      const snap = await getDocs(q);
      if (snap.empty) return [];
      
      const eventIds = snap.docs.map(b => b.data().eventId);
      const allEvents = await this.getEvents();
      return allEvents.filter(e => eventIds.includes(e.id));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `bookmarks/${userId}`);
      throw error;
    }
  },

  async joinEvent(eventId: string, userId: string): Promise<void> {
    try {
      const bannedQ = query(collection(firestoreDb, 'bannedUsers'), where('eventId', '==', eventId), where('userId', '==', userId));
      const bannedSnap = await getDocs(bannedQ);
      if (!bannedSnap.empty) throw new Error("You have been banned from this event.");
      
      const partQ = query(collection(firestoreDb, 'participants'), where('eventId', '==', eventId), where('userId', '==', userId));
      const partSnap = await getDocs(partQ);
      if (!partSnap.empty) return;

      const id = generateId();
      await setDoc(doc(firestoreDb, 'participants', id), { id, eventId, userId, joinedAt: new Date().toISOString() });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `participants/${eventId}/${userId}`);
      throw error;
    }
  },

  async leaveEvent(eventId: string, userId: string): Promise<void> {
    try {
      const q = query(collection(firestoreDb, 'participants'), where('eventId', '==', eventId), where('userId', '==', userId));
      const snap = await getDocs(q);
      if (!snap.empty) {
        await deleteDoc(doc(firestoreDb, 'participants', snap.docs[0].id));
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `participants/${eventId}/${userId}`);
      throw error;
    }
  },

  async getJoinedEvents(userId: string): Promise<Event[]> {
    try {
      const q = query(collection(firestoreDb, 'participants'), where('userId', '==', userId));
      const snap = await getDocs(q);
      if (snap.empty) return [];
      
      const eventIds = snap.docs.map(p => p.data().eventId);
      const allEvents = await this.getEvents();
      return allEvents.filter(e => eventIds.includes(e.id));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `participants/${userId}`);
      throw error;
    }
  },

  async hasJoined(eventId: string, userId: string): Promise<boolean> {
    try {
      const bannedQ = query(collection(firestoreDb, 'bannedUsers'), where('eventId', '==', eventId), where('userId', '==', userId));
      const bannedSnap = await getDocs(bannedQ);
      if (!bannedSnap.empty) return false;
      
      const q = query(collection(firestoreDb, 'participants'), where('eventId', '==', eventId), where('userId', '==', userId));
      const snap = await getDocs(q);
      return !snap.empty;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `participants/${eventId}/${userId}`);
      throw error;
    }
  },

  async getEventParticipantsWithDetails(eventId: string) {
    try {
      const pSnap = await getDocs(query(collection(firestoreDb, 'participants'), where('eventId', '==', eventId)));
      const uSnap = await getDocs(collection(firestoreDb, 'users'));
      const users = uSnap.docs.map(d => d.data() as User);
      
      return pSnap.docs.map(p => {
        const pData = p.data() as EventParticipant;
        const user = users.find(u => u.id === pData.userId);
        return { ...pData, user };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `participants/${eventId}`);
      throw error;
    }
  },

  async banUser(eventId: string, userId: string, reason: string) {
    try {
      const bannedQ = query(collection(firestoreDb, 'bannedUsers'), where('eventId', '==', eventId), where('userId', '==', userId));
      const bannedSnap = await getDocs(bannedQ);
      if (bannedSnap.empty) {
         const id = generateId();
         await setDoc(doc(firestoreDb, 'bannedUsers', id), { id, eventId, userId, reason, createdAt: new Date().toISOString() });
      }
      const partQ = query(collection(firestoreDb, 'participants'), where('eventId', '==', eventId), where('userId', '==', userId));
      const partSnap = await getDocs(partQ);
      if (!partSnap.empty) {
         await deleteDoc(doc(firestoreDb, 'participants', partSnap.docs[0].id));
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `bannedUsers/${eventId}`);
      throw error;
    }
  },

  async checkIfBanned(eventId: string, userId: string): Promise<boolean> {
    try {
      const q = query(collection(firestoreDb, 'bannedUsers'), where('eventId', '==', eventId), where('userId', '==', userId));
      const snap = await getDocs(q);
      return !snap.empty;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `bannedUsers/${eventId}/${userId}`);
      throw error;
    }
  },

  async getBannedUsers(eventId: string) {
    try {
      const bSnap = await getDocs(query(collection(firestoreDb, 'bannedUsers'), where('eventId', '==', eventId)));
      const uSnap = await getDocs(collection(firestoreDb, 'users'));
      const users = uSnap.docs.map(d => d.data() as User);
      
      return bSnap.docs.map(b => {
        const bData = b.data();
        const user = users.find(u => u.id === bData.userId);
        return { ...bData, user };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `bannedUsers/${eventId}`);
      throw error;
    }
  },

  async getEventUpdates(eventId: string) {
    try {
      const q = query(collection(firestoreDb, 'updates'), where('eventId', '==', eventId));
      const snap = await getDocs(q);
      const updates = snap.docs.map(d => d.data() as any);
      return updates.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `updates/${eventId}`);
      throw error;
    }
  }
};
