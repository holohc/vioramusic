import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, signOut, type AuthError } from 'firebase/auth';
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

export interface AuthResult {
  user: any;
  error?: string | null;
  code?: string | null;
}

export async function loginWithGoogle(): Promise<AuthResult> {
  // Check if running on dynamic preview sandbox that cannot support popup
  if (typeof window !== 'undefined' && window.location.hostname.endsWith('.v0.build')) {
    const msg = 'Google Sign-In is unavailable on dynamic preview sandboxes. You can continue as Guest with full local sound features.';
    console.warn('[Viora Auth]', msg);
    return { user: null, error: msg, code: 'auth/unauthorized-domain' };
  }

  // Firebase allows only one popup operation at a time. Reuse active request
  if (googleSignInRequest) {
    try {
      const res = await googleSignInRequest;
      return { user: res.user, error: null };
    } catch {
      return { user: null, error: null };
    }
  }

  try {
    googleSignInRequest = signInWithPopup(auth, googleProvider);
    const res = await googleSignInRequest;
    return { user: res.user, error: null };
  } catch (error: any) {
    const authError = error as Partial<AuthError>;
    const code = authError.code || 'unknown';

    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      return { user: null, error: null, code };
    }

    if (code === 'auth/unauthorized-domain') {
      const currentHost = typeof window !== 'undefined' ? window.location.hostname : 'your domain';
      const msg = `Domain "${currentHost}" is not yet authorized in Firebase Console (Authentication > Settings > Authorized Domains). You can continue as Guest or add this domain in Firebase.`;
      console.warn('[Viora Auth]', msg);
      return { user: null, error: msg, code };
    }

    if (code === 'auth/popup-blocked') {
      try {
        await signInWithRedirect(auth, googleProvider);
        return { user: null, error: null };
      } catch {
        const msg = 'The Google Sign-In popup was blocked by your browser. Please allow popups for this site, or explore as Guest.';
        console.warn('[Viora Auth]', msg);
        return { user: null, error: msg, code };
      }
    }

    const genericMsg = authError.message || 'Authentication encountered an error. Please try again or continue as Guest.';
    console.warn('[Viora Auth Error]', code, genericMsg);
    return { user: null, error: genericMsg, code };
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
