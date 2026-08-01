import { Event } from '../types';
import { NotificationService } from '../modules/notifications/services/notificationService';
import toast from 'react-hot-toast';

export const reminderService = {
  getReminders(userId: string): string[] {
    try {
      const raw = localStorage.getItem(`nomad_reminders_${userId}`);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },

  saveReminders(userId: string, reminders: string[]): void {
    try {
      localStorage.setItem(`nomad_reminders_${userId}`, JSON.stringify(reminders));
    } catch (e) {
      console.error('Failed to save reminders', e);
    }
  },

  isReminderSet(eventId: string, userId: string): boolean {
    if (!userId || !eventId) return false;
    const list = this.getReminders(userId);
    return list.includes(eventId);
  },

  async toggleReminder(event: Event, userId: string): Promise<boolean> {
    if (!userId || !event) return false;

    const list = this.getReminders(userId);
    const exists = list.includes(event.id);

    if (exists) {
      const updated = list.filter(id => id !== event.id);
      this.saveReminders(userId, updated);
      toast.success(`Reminder turned OFF for "${event.name}"`);
      return false;
    } else {
      // Check browser notification permissions
      if ('Notification' in window && Notification.permission === 'default') {
        try {
          await Notification.requestPermission();
        } catch (e) {
          console.warn("Notification permission request error", e);
        }
      }

      const updated = [...list, event.id];
      this.saveReminders(userId, updated);

      // Trigger standard in-app notification entry
      try {
        await NotificationService.sendNotification(
          userId,
          'Event Update',
          `Reminder Set: ${event.name}`,
          `You will receive alerts prior to ${event.name} starting on ${new Date(event.startDate).toLocaleDateString()}.`,
          event.id
        );
      } catch (err) {
        console.warn("Failed to create in-app notification record", err);
      }

      // Show native browser notification if granted
      if ('Notification' in window && Notification.permission === 'granted') {
        try {
          new Notification(`Reminder set for ${event.name}`, {
            body: `Event starts on ${new Date(event.startDate).toLocaleString()}. We will keep you updated!`,
            icon: 'https://www.dropbox.com/scl/fi/eez8in6tuf5mgf3b4scz1/Nomad.svg?rlkey=6x9d65a0tljcelq7n6gmiy9px&raw=1'
          });
        } catch (e) {
          console.warn("Native Notification trigger error", e);
        }
      }

      toast.success(`Reminder set! You'll be alerted for "${event.name}" 🔔`);
      return true;
    }
  }
};
