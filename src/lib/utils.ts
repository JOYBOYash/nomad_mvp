import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

// Tailwind class merger
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Simple ID generator
export function generateId() {
  return Math.random().toString(36).substring(2, 15);
}

// Dev users for testing
export const DEV_USERS = [
  { id: 'usr_1', name: 'Alex (Dev)', email: 'alex@nomad.dev', avatarUrl: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Alex' },
  { id: 'usr_2', name: 'Bob (Dev)', email: 'bob@nomad.dev', avatarUrl: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Bob' },
  { id: 'usr_3', name: 'Taylor (Dev)', email: 'taylor@nomad.dev', avatarUrl: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Taylor' }
];

export function formatDate(isoString: string) {
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(isoString));
}

export function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Radius of the earth in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * 
    Math.sin(dLon / 2) * Math.sin(dLon / 2); 
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)); 
  return R * c; // Distance in km
}
