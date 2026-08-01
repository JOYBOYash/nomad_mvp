import { db } from './db';
import toast from 'react-hot-toast';

export interface OfflineAction {
  id: string;
  type: 'TOGGLE_BOOKMARK' | 'SUBMIT_REGISTRATION' | 'LEAVE_EVENT';
  eventId: string;
  userId: string;
  payload?: any;
  timestamp: number;
}

const STORAGE_KEY = 'nomad_offline_sync_queue';

export const offlineSyncService = {
  getQueue(): OfflineAction[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },

  saveQueue(queue: OfflineAction[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
    } catch (e) {
      console.error('Failed to save offline queue to localStorage', e);
    }
  },

  enqueue(action: Omit<OfflineAction, 'id' | 'timestamp'>): OfflineAction {
    const queue = this.getQueue();
    // Remove duplicate action for same event/user/type if already in queue
    const filtered = queue.filter(
      item => !(item.type === action.type && item.eventId === action.eventId && item.userId === action.userId)
    );

    const newItem: OfflineAction = {
      ...action,
      id: `sync_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      timestamp: Date.now()
    };

    filtered.push(newItem);
    this.saveQueue(filtered);

    // Register SW background sync if supported
    if ('serviceWorker' in navigator && 'SyncManager' in window) {
      navigator.serviceWorker.ready.then((reg: any) => {
        reg.sync.register('nomad-sync').catch(() => {});
      }).catch(() => {});
    }

    return newItem;
  },

  async processQueue(): Promise<number> {
    if (!navigator.onLine) return 0;
    const queue = this.getQueue();
    if (queue.length === 0) return 0;

    let syncedCount = 0;
    const remainingQueue: OfflineAction[] = [];

    for (const item of queue) {
      try {
        if (item.type === 'TOGGLE_BOOKMARK') {
          await db.toggleBookmark(item.eventId, item.userId);
          syncedCount++;
        } else if (item.type === 'SUBMIT_REGISTRATION') {
          if (item.payload && item.payload.regType) {
            await db.createRegistration(
              item.userId,
              item.eventId,
              item.payload.regType || 'Solo',
              'Free',
              item.payload.referralCode
            );
          } else {
            await db.joinEvent(item.eventId, item.userId);
          }
          syncedCount++;
        } else if (item.type === 'LEAVE_EVENT') {
          await db.leaveEvent(item.eventId, item.userId);
          syncedCount++;
        }
      } catch (err) {
        console.warn(`Failed to process offline sync item ${item.id}:`, err);
        remainingQueue.push(item);
      }
    }

    this.saveQueue(remainingQueue);

    if (syncedCount > 0) {
      toast.success(`Online connection restored! Synced ${syncedCount} offline bookmark/registration updates.`);
    }

    return syncedCount;
  },

  initAutoSync(): void {
    // Process queue when window returns online
    window.addEventListener('online', () => {
      this.processQueue();
    });

    // Listen for service worker background sync signals
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', (event) => {
        if (event.data && event.data.type === 'PROCESS_OFFLINE_SYNC') {
          this.processQueue();
        }
      });
    }

    // Try processing immediately if online and items exist
    if (navigator.onLine && this.getQueue().length > 0) {
      this.processQueue();
    }
  }
};
