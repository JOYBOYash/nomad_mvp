import { Organization, OrganizationType, User, Event } from '@/src/types';
import { generateId } from '@/src/lib/utils';
import { firestoreDb, cleanPayload } from '@/src/lib/firebase';
import { collection, doc, getDoc, getDocs, setDoc, query, where, updateDoc, deleteDoc } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '@/src/lib/firestoreErrorHandler';

export const OrganizationService = {
  async createOrganization(
    ownerId: string, 
    name: string, 
    description: string, 
    type: OrganizationType, 
    logoUrl?: string, 
    coverImageUrl?: string,
    websiteUrl?: string,
    email?: string,
    socialTwitter?: string,
    socialLinkedin?: string,
    location?: string
  ): Promise<Organization> {
    const id = generateId();
    try {
      const org: Organization = {
        id,
        name,
        description,
        type,
        logoUrl: logoUrl || `https://api.dicebear.com/9.x/identicon/svg?seed=${encodeURIComponent(name)}`,
        coverImageUrl: coverImageUrl || `https://picsum.photos/seed/${encodeURIComponent(id)}/800/300`,
        websiteUrl,
        email,
        socialTwitter,
        socialLinkedin,
        location,
        verified: false,
        createdAt: new Date().toISOString(),
        ownerId,
        membersCount: 1,
        members: [ownerId],
        followers: []
      };
      
      await setDoc(doc(firestoreDb, 'organizations', id), cleanPayload(org));
      
      // Also add Owner as member in a helper collection
      const memberDocId = `${org.id}_${ownerId}`;
      await setDoc(doc(firestoreDb, 'orgMembers', memberDocId), {
        id: memberDocId,
        orgId: org.id,
        userId: ownerId,
        role: 'Owner',
        joinedAt: new Date().toISOString()
      });

      return org;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `organizations/${id}`);
      throw error;
    }
  },

  async updateOrganization(id: string, currentUserId: string, updates: Partial<Organization>): Promise<Organization> {
    try {
      const orgRef = doc(firestoreDb, 'organizations', id);
      const snap = await getDoc(orgRef);
      if (!snap.exists()) throw new Error("Organization not found");
      const org = snap.data() as Organization;
      
      if (org.ownerId !== currentUserId) throw new Error("Unauthorized: Only the Owner can perform settings updates.");
      
      const updated = { ...org, ...updates };
      await updateDoc(orgRef, cleanPayload(updated));
      return updated;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `organizations/${id}`);
      throw error;
    }
  },

  async getOrganizations(): Promise<Organization[]> {
    try {
      const snap = await getDocs(collection(firestoreDb, 'organizations'));
      return snap.docs.map(d => d.data() as Organization);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'organizations');
      throw error;
    }
  },

  async getOrganization(id: string): Promise<Organization | null> {
    try {
      const snap = await getDoc(doc(firestoreDb, 'organizations', id));
      return snap.exists() ? (snap.data() as Organization) : null;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `organizations/${id}`);
      throw error;
    }
  },

  async followOrganization(orgId: string, userId: string): Promise<void> {
    try {
      const orgRef = doc(firestoreDb, 'organizations', orgId);
      const snap = await getDoc(orgRef);
      if (!snap.exists()) throw new Error("Organization not found");
      const org = snap.data() as Organization;
      
      const followers = org.followers || [];
      if (!followers.includes(userId)) {
        followers.push(userId);
        await updateDoc(orgRef, { followers });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `organizations/${orgId}/follow`);
      throw error;
    }
  },

  async unfollowOrganization(orgId: string, userId: string): Promise<void> {
    try {
      const orgRef = doc(firestoreDb, 'organizations', orgId);
      const snap = await getDoc(orgRef);
      if (!snap.exists()) throw new Error("Organization not found");
      const org = snap.data() as Organization;
      
      let followers = org.followers || [];
      if (followers.includes(userId)) {
        followers = followers.filter(id => id !== userId);
        await updateDoc(orgRef, { followers });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `organizations/${orgId}/unfollow`);
      throw error;
    }
  },

  async getOrganizationMembers(orgId: string): Promise<{ user: User; role: string; joinedAt: string }[]> {
    try {
      const q = query(collection(firestoreDb, 'orgMembers'), where('orgId', '==', orgId));
      const membersSnap = await getDocs(q);
      const usersSnap = await getDocs(collection(firestoreDb, 'users'));
      const allUsers = usersSnap.docs.map(d => d.data() as User);
      
      return membersSnap.docs.map(d => {
        const data = d.data();
        const user = allUsers.find(u => u.id === data.userId);
        return {
          user: user || { id: data.userId, name: 'Unknown User', email: '', avatarUrl: `https://api.dicebear.com/9.x/initials/svg?seed=U`, createdAt: '' },
          role: data.role || 'Member',
          joinedAt: data.joinedAt || new Date().toISOString()
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `organizations/${orgId}/members`);
      throw error;
    }
  },

  async inviteMemberToOrganization(orgId: string, inviteeEmail: string, currentUserId: string): Promise<void> {
    try {
      // Find user by email
      const uQ = query(collection(firestoreDb, 'users'), where('email', '==', inviteeEmail));
      const uSnap = await getDocs(uQ);
      if (uSnap.empty) throw new Error("No user registered with this email address.");
      
      const invitee = uSnap.docs[0].data() as User;
      const orgRef = doc(firestoreDb, 'organizations', orgId);
      const orgSnap = await getDoc(orgRef);
      if (!orgSnap.exists()) throw new Error("Organization not found");
      const org = orgSnap.data() as Organization;
      
      if (org.ownerId !== currentUserId) throw new Error("Only the owner can invite members.");
      
      const members = org.members || [];
      if (members.includes(invitee.id)) throw new Error("User is already a member of this organization.");
      
      // Store in a pending invitations collection
      const id = generateId();
      await setDoc(doc(firestoreDb, 'orgInvitations', id), {
        id,
        orgId,
        orgName: org.name,
        inviteeId: invitee.id,
        invitedBy: currentUserId,
        status: 'Pending',
        createdAt: new Date().toISOString()
      });

      // Create a notification for the invited user
      const notifId = generateId();
      await setDoc(doc(firestoreDb, 'notifications', notifId), {
        id: notifId,
        userId: invitee.id,
        type: 'Coordinator Invitation', // reuse or mapping
        title: `Organization Invitation: ${org.name}`,
        description: `You have been invited to join the organization "${org.name}" as a member.`,
        read: false,
        createdAt: new Date().toISOString()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `organizations/${orgId}/invite`);
      throw error;
    }
  },

  async acceptOrgInvitation(invitationId: string, userId: string): Promise<void> {
    try {
      const invRef = doc(firestoreDb, 'orgInvitations', invitationId);
      const invSnap = await getDoc(invRef);
      if (!invSnap.exists()) throw new Error("Invitation not found");
      const inv = invSnap.data();
      
      if (inv.inviteeId !== userId) throw new Error("Unauthorized invitation accept.");
      
      const orgId = inv.orgId;
      const orgRef = doc(firestoreDb, 'organizations', orgId);
      const orgSnap = await getDoc(orgRef);
      if (!orgSnap.exists()) throw new Error("Organization no longer exists.");
      const org = orgSnap.data() as Organization;
      
      const members = org.members || [];
      if (!members.includes(userId)) {
        members.push(userId);
        await updateDoc(orgRef, {
          members,
          membersCount: members.length
        });
        
        // Add member record
        const memberDocId = `${orgId}_${userId}`;
        await setDoc(doc(firestoreDb, 'orgMembers', memberDocId), {
          id: memberDocId,
          orgId,
          userId,
          role: 'Member',
          joinedAt: new Date().toISOString()
        });
      }
      
      await updateDoc(invRef, { status: 'Accepted' });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `invitations/${invitationId}/accept`);
      throw error;
    }
  },

  async declineOrgInvitation(invitationId: string, userId: string): Promise<void> {
    try {
      const invRef = doc(firestoreDb, 'orgInvitations', invitationId);
      const invSnap = await getDoc(invRef);
      if (!invSnap.exists()) throw new Error("Invitation not found");
      const inv = invSnap.data();
      
      if (inv.inviteeId !== userId) throw new Error("Unauthorized invitation decline.");
      
      await updateDoc(invRef, { status: 'Rejected' });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `invitations/${invitationId}/decline`);
      throw error;
    }
  },

  async getOrgInvitationsForUser(userId: string): Promise<any[]> {
    try {
      const q = query(collection(firestoreDb, 'orgInvitations'), where('inviteeId', '==', userId), where('status', '==', 'Pending'));
      const snap = await getDocs(q);
      return snap.docs.map(d => d.data());
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `users/${userId}/org-invitations`);
      throw error;
    }
  },

  async removeMemberFromOrganization(orgId: string, memberId: string, currentUserId: string): Promise<void> {
    try {
      const orgRef = doc(firestoreDb, 'organizations', orgId);
      const orgSnap = await getDoc(orgRef);
      if (!orgSnap.exists()) throw new Error("Organization not found");
      const org = orgSnap.data() as Organization;
      
      if (org.ownerId !== currentUserId) throw new Error("Only the owner can remove members.");
      if (memberId === org.ownerId) throw new Error("Cannot remove the owner of the organization.");
      
      let members = org.members || [];
      if (members.includes(memberId)) {
        members = members.filter(id => id !== memberId);
        await updateDoc(orgRef, {
          members,
          membersCount: members.length
        });
        
        await deleteDoc(doc(firestoreDb, 'orgMembers', `${orgId}_${memberId}`));
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `organizations/${orgId}/members/${memberId}`);
      throw error;
    }
  },

  async transferOrganizationOwnership(orgId: string, newOwnerId: string, currentUserId: string): Promise<void> {
    try {
      const orgRef = doc(firestoreDb, 'organizations', orgId);
      const orgSnap = await getDoc(orgRef);
      if (!orgSnap.exists()) throw new Error("Organization not found");
      const org = orgSnap.data() as Organization;
      
      if (org.ownerId !== currentUserId) throw new Error("Only the owner can transfer ownership.");
      
      const members = org.members || [];
      if (!members.includes(newOwnerId)) {
        throw new Error("New owner must be a member of the organization first.");
      }
      
      await updateDoc(orgRef, { ownerId: newOwnerId });
      
      // Update role in members collection
      await updateDoc(doc(firestoreDb, 'orgMembers', `${orgId}_${currentUserId}`), { role: 'Member' });
      await updateDoc(doc(firestoreDb, 'orgMembers', `${orgId}_${newOwnerId}`), { role: 'Owner' });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `organizations/${orgId}/transfer`);
      throw error;
    }
  },

  async getOrganizationEvents(orgId: string): Promise<Event[]> {
    try {
      const q = query(collection(firestoreDb, 'events'), where('organizationId', '==', orgId));
      const snap = await getDocs(q);
      return snap.docs.map(d => d.data() as Event);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `organizations/${orgId}/events`);
      throw error;
    }
  },

  async getUserOrganizations(userId: string): Promise<Organization[]> {
    try {
      // Find organizations where userId is in the members array
      const q = query(collection(firestoreDb, 'organizations'), where('members', 'array-contains', userId));
      const snap = await getDocs(q);
      return snap.docs.map(d => d.data() as Organization);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `users/${userId}/organizations`);
      throw error;
    }
  }
};
