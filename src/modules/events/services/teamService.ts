import { EventTeam, User, Event } from '@/src/types';
import { generateId } from '@/src/lib/utils';
import { firestoreDb, cleanPayload } from '@/src/lib/firebase';
import { collection, doc, getDoc, getDocs, setDoc, query, where, updateDoc, deleteDoc } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '@/src/lib/firestoreErrorHandler';

export const TeamService = {
  async createTeam(eventId: string, name: string, leaderId: string): Promise<EventTeam> {
    const id = generateId();
    try {
      // Check if user is already in a team for this event
      const existingQ = query(
        collection(firestoreDb, 'teams'),
        where('eventId', '==', eventId),
        where('memberIds', 'array-contains', leaderId)
      );
      const existingSnap = await getDocs(existingQ);
      if (!existingSnap.empty) {
        throw new Error("You are already a member of a team for this event.");
      }

      const team: EventTeam = {
        id,
        eventId,
        name,
        leaderId,
        memberIds: [leaderId],
        invitedIds: [],
        createdAt: new Date().toISOString()
      };

      await setDoc(doc(firestoreDb, 'teams', id), cleanPayload(team));
      return team;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `teams/${id}`);
      throw error;
    }
  },

  async getTeam(id: string): Promise<EventTeam | null> {
    try {
      const snap = await getDoc(doc(firestoreDb, 'teams', id));
      return snap.exists() ? (snap.data() as EventTeam) : null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `teams/${id}`);
      throw error;
    }
  },

  async inviteTeamMember(teamId: string, inviteeEmail: string, leaderId: string): Promise<void> {
    try {
      const teamRef = doc(firestoreDb, 'teams', teamId);
      const teamSnap = await getDoc(teamRef);
      if (!teamSnap.exists()) throw new Error("Team not found");
      const team = teamSnap.data() as EventTeam;

      if (team.leaderId !== leaderId) throw new Error("Only the team leader can invite members.");

      // Check event's max team size
      const eventSnap = await getDoc(doc(firestoreDb, 'events', team.eventId));
      if (!eventSnap.exists()) throw new Error("Event not found");
      const event = eventSnap.data() as Event;
      const maxTeamSize = event.maxTeamSize || 999;

      const totalExpected = team.memberIds.length + team.invitedIds.length;
      if (totalExpected >= maxTeamSize) {
        throw new Error(`This team has reached or is pending the maximum team size of ${maxTeamSize}.`);
      }

      // Find user by email
      const uQ = query(collection(firestoreDb, 'users'), where('email', '==', inviteeEmail));
      const uSnap = await getDocs(uQ);
      if (uSnap.empty) throw new Error("No user registered with this email address.");
      const invitee = uSnap.docs[0].data() as User;

      if (team.memberIds.includes(invitee.id)) throw new Error("User is already a member of this team.");
      if (team.invitedIds.includes(invitee.id)) throw new Error("User has already been invited to this team.");

      // Check if invitee is already in another team for this event
      const otherQ = query(
        collection(firestoreDb, 'teams'),
        where('eventId', '==', team.eventId),
        where('memberIds', 'array-contains', invitee.id)
      );
      const otherSnap = await getDocs(otherQ);
      if (!otherSnap.empty) {
        throw new Error("This user is already a member of another team for this event.");
      }

      const invitedIds = [...team.invitedIds, invitee.id];
      await updateDoc(teamRef, { invitedIds });

      // Create P2P notification
      const notifId = generateId();
      await setDoc(doc(firestoreDb, 'notifications', notifId), {
        id: notifId,
        userId: invitee.id,
        type: 'Team Invitation',
        title: `Team Invitation: ${team.name}`,
        description: `You have been invited to join the team "${team.name}" for this event.`,
        eventId: team.eventId,
        read: false,
        createdAt: new Date().toISOString()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `teams/${teamId}/invite`);
      throw error;
    }
  },

  async acceptTeamInvitation(teamId: string, userId: string): Promise<void> {
    try {
      const teamRef = doc(firestoreDb, 'teams', teamId);
      const teamSnap = await getDoc(teamRef);
      if (!teamSnap.exists()) throw new Error("Team not found");
      const team = teamSnap.data() as EventTeam;

      if (!team.invitedIds.includes(userId)) throw new Error("No pending invitation found for this team.");

      // Check if user is already in another team
      const otherQ = query(
        collection(firestoreDb, 'teams'),
        where('eventId', '==', team.eventId),
        where('memberIds', 'array-contains', userId)
      );
      const otherSnap = await getDocs(otherQ);
      if (!otherSnap.empty) {
        // Clear invitation first
        const invitedIds = team.invitedIds.filter(id => id !== userId);
        await updateDoc(teamRef, { invitedIds });
        throw new Error("You are already a member of another team for this event.");
      }

      const memberIds = [...team.memberIds, userId];
      const invitedIds = team.invitedIds.filter(id => id !== userId);

      await updateDoc(teamRef, { memberIds, invitedIds });

      // Notify leader
      const notifId = generateId();
      await setDoc(doc(firestoreDb, 'notifications', notifId), {
        id: notifId,
        userId: team.leaderId,
        type: 'Team Invitation',
        title: 'Invitation Accepted! 👥',
        description: `A user has accepted your invitation and joined team "${team.name}".`,
        eventId: team.eventId,
        read: false,
        createdAt: new Date().toISOString()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `teams/${teamId}/accept`);
      throw error;
    }
  },

  async declineTeamInvitation(teamId: string, userId: string): Promise<void> {
    try {
      const teamRef = doc(firestoreDb, 'teams', teamId);
      const teamSnap = await getDoc(teamRef);
      if (!teamSnap.exists()) throw new Error("Team not found");
      const team = teamSnap.data() as EventTeam;

      const invitedIds = team.invitedIds.filter(id => id !== userId);
      await updateDoc(teamRef, { invitedIds });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `teams/${teamId}/decline`);
      throw error;
    }
  },

  async leaveTeam(teamId: string, userId: string): Promise<void> {
    try {
      const teamRef = doc(firestoreDb, 'teams', teamId);
      const teamSnap = await getDoc(teamRef);
      if (!teamSnap.exists()) throw new Error("Team not found");
      const team = teamSnap.data() as EventTeam;

      if (!team.memberIds.includes(userId)) throw new Error("You are not a member of this team.");

      if (team.leaderId === userId) {
        if (team.memberIds.length > 1) {
          throw new Error("You are the leader. Please transfer leadership before leaving.");
        } else {
          // Dissolve team entirely if leader is the only member
          await deleteDoc(teamRef);
          return;
        }
      }

      const memberIds = team.memberIds.filter(id => id !== userId);
      await updateDoc(teamRef, { memberIds });
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `teams/${teamId}/leave`);
      throw error;
    }
  },

  async transferTeamLeader(teamId: string, newLeaderId: string, currentLeaderId: string): Promise<void> {
    try {
      const teamRef = doc(firestoreDb, 'teams', teamId);
      const teamSnap = await getDoc(teamRef);
      if (!teamSnap.exists()) throw new Error("Team not found");
      const team = teamSnap.data() as EventTeam;

      if (team.leaderId !== currentLeaderId) throw new Error("Only the leader can transfer leadership.");
      if (!team.memberIds.includes(newLeaderId)) throw new Error("The new leader must be an active member of this team.");

      await updateDoc(teamRef, { leaderId: newLeaderId });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `teams/${teamId}/transfer`);
      throw error;
    }
  },

  async getEventTeams(eventId: string): Promise<{ team: EventTeam; leader: User; members: User[] }[]> {
    try {
      const q = query(collection(firestoreDb, 'teams'), where('eventId', '==', eventId));
      const snap = await getDocs(q);
      const usersSnap = await getDocs(collection(firestoreDb, 'users'));
      const allUsers = usersSnap.docs.map(d => d.data() as User);

      return snap.docs.map(d => {
        const team = d.data() as EventTeam;
        const leader = allUsers.find(u => u.id === team.leaderId) || {
          id: team.leaderId,
          name: 'Unknown Leader',
          email: '',
          avatarUrl: `https://api.dicebear.com/9.x/initials/svg?seed=Leader`,
          createdAt: ''
        };
        const members = team.memberIds.map(id => allUsers.find(u => u.id === id)).filter(Boolean) as User[];
        return { team, leader, members };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `teams/event/${eventId}`);
      throw error;
    }
  },

  async getUserTeams(userId: string): Promise<EventTeam[]> {
    try {
      const q = query(collection(firestoreDb, 'teams'), where('memberIds', 'array-contains', userId));
      const snap = await getDocs(q);
      return snap.docs.map(d => d.data() as EventTeam);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `teams/user/${userId}`);
      throw error;
    }
  }
};
