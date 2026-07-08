import { Organization, OrganizationType } from '@/src/types';
import { generateId } from '@/src/lib/utils';
import { firestoreDb } from '@/src/lib/firebase';
import { collection, doc, getDoc, getDocs, setDoc, query, where } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '@/src/lib/firestoreErrorHandler';

export const OrganizationService = {
  async createOrganization(ownerId: string, name: string, description: string, type: OrganizationType, logoUrl?: string, websiteUrl?: string): Promise<Organization> {
    const id = generateId();
    try {
      const org: Organization = {
        id,
        name,
        description,
        type,
        logoUrl: logoUrl || `https://api.dicebear.com/9.x/identicon/svg?seed=${name}`,
        websiteUrl,
        createdAt: new Date().toISOString(),
        ownerId,
        membersCount: 1
      };
      
      await setDoc(doc(firestoreDb, 'organizations', id), org);
      return org;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `organizations/${id}`);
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
  }
};
