import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, type AuthError } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

// Support environment variable overrides for custom production deployment domains
const effectiveConfig = {
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || firebaseConfig.projectId,
  appId: import.meta.env.VITE_FIREBASE_APP_ID || firebaseConfig.appId,
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || firebaseConfig.apiKey,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || firebaseConfig.authDomain,
  firestoreDatabaseId: import.meta.env.VITE_FIREBASE_DATABASE_ID || firebaseConfig.firestoreDatabaseId,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || firebaseConfig.storageBucket,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || firebaseConfig.messagingSenderId,
};

// Initialize Firebase App
const app = initializeApp(effectiveConfig);

// CRITICAL: Must use firestoreDatabaseId from firebase-applet-config.json
export const db = getFirestore(app, effectiveConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    console.log('Firebase connection verified');
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firebase connection: client appears offline, check network or configuration.');
    }
  }
}

let googleSignInRequest: Promise<Awaited<ReturnType<typeof signInWithPopup>>> | null = null;

export async function loginWithGoogle() {
  // Firebase cannot open an auth popup from a domain that is not authorized.
  // Preview domains are dynamic, so fail closed without starting a popup that
  // Firebase will immediately reject and cancel.
  if (typeof window !== 'undefined' && window.location.hostname.endsWith('.v0.build')) {
    console.warn('[v0] Google sign-in is unavailable on this unauthorized preview domain.');
    return null;
  }

  // Firebase allows only one popup operation at a time. Reuse the active request
  // so rapid clicks cannot cancel the first popup and trigger an assertion error.
  if (googleSignInRequest) return (await googleSignInRequest).user;

  googleSignInRequest = signInWithPopup(auth, googleProvider);

  try {
    return (await googleSignInRequest).user;
  } catch (error) {
    const authError = error as Partial<AuthError>;

    if (
      authError.code === 'auth/cancelled-popup-request' ||
      authError.code === 'auth/popup-closed-by-user' ||
      authError.code === 'auth/unauthorized-domain'
    ) {
      if (authError.code === 'auth/unauthorized-domain') {
        console.warn('[v0] Google sign-in is unavailable on this unauthorized domain.');
      }
      return null;
    }

    throw error;
  } finally {
    googleSignInRequest = null;
  }
}

export async function logoutUser() {
  try {
    await signOut(auth);
  } catch (error) {
    console.error('Logout error:', error);
    throw error;
  }
}
