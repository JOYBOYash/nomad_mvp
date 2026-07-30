import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const apiKey = import.meta.env.NEXT_PUBLIC_FIREBASE_API_KEY;
const authDomain = import.meta.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN;
const projectId = import.meta.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const storageBucket = import.meta.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
const messagingSenderId = import.meta.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID;
const appId = import.meta.env.NEXT_PUBLIC_FIREBASE_APP_ID;
const measurementId = import.meta.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID;

const firebaseConfig = {
  apiKey,
  authDomain,
  projectId,
  storageBucket,
  messagingSenderId,
  appId,
  measurementId
};

const isValidConfig = !!apiKey && apiKey !== 'undefined' && apiKey !== '';

let app: any = null;
let auth: any = null;
let provider: any = null;
let firestoreDb: any = null;
let storage: any = null;

if (isValidConfig) {
  try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    provider = new GoogleAuthProvider();
    provider.setCustomParameters({
      prompt: 'select_account'
    });
    firestoreDb = getFirestore(app);
    storage = getStorage(app);
  } catch (error) {
    console.error("Firebase SDK failed to initialize with the provided configuration parameters:", error);
  }
} else {
  console.warn("WARNING: Firebase configuration is missing or incomplete! Please supply actual credential values in /.env or /.env.example to enable database functions.");
}

export function cleanPayload<T = any>(obj: T): T {
  if (obj === null || obj === undefined) return obj;
  if (Array.isArray(obj)) {
    return obj.map(item => cleanPayload(item)) as any;
  }
  if (typeof obj === 'object') {
    const cleaned: any = {};
    for (const key of Object.keys(obj)) {
      const val = (obj as any)[key];
      if (val !== undefined) {
        cleaned[key] = cleanPayload(val);
      }
    }
    return cleaned;
  }
  return obj;
}

export { app, auth, provider, firestoreDb, storage, isValidConfig };

