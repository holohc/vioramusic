import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, loginWithGoogle, logoutUser, handleFirestoreError, OperationType, testConnection } from '../firebase';
import { UserProfile } from '../types';

interface AuthContextType {
  user: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  guestMode: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signIn: () => Promise<void>;
  signOutUser: () => Promise<void>;
  continueAsGuest: () => void;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  deleteUserData: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [guestMode, setGuestMode] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    // Test initial connection as required by skill guidelines
    testConnection();

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        setGuestMode(false);
        setAuthError(null);
        const userDocRef = doc(db, 'users', currentUser.uid);
        try {
          const docSnap = await getDoc(userDocRef);
          if (docSnap.exists()) {
            setUserProfile(docSnap.data() as UserProfile);
          } else {
            // Initialize new user profile
            const newProfile: UserProfile = {
              uid: currentUser.uid,
              email: currentUser.email || 'user@viora.app',
              displayName: currentUser.displayName || 'Viora Listener',
              photoURL: currentUser.photoURL || '',
              primaryLanguage: 'Tamil',
              secondaryLanguages: 'English, Hindi',
              favoriteGenres: 'Melody, Acoustic, Lo-Fi, Synthwave',
              favoriteArtists: 'A.R. Rahman, Anirudh, Harris Jayaraj, The Weeknd',
              theme: 'dark',
              discoveryBalance: 'balanced',
              backgroundPlayback: true,
              autoplay: true,
              audioQuality: 'high',
              updatedAt: serverTimestamp(),
            };
            await setDoc(userDocRef, newProfile);
            setUserProfile(newProfile);
          }
        } catch (error) {
          console.warn('Firestore user profile fetch warning:', error);
          // Set temporary profile in memory so session continues seamlessly
          setUserProfile({
            uid: currentUser.uid,
            email: currentUser.email || 'user@viora.app',
            displayName: currentUser.displayName || 'Viora Listener',
            photoURL: currentUser.photoURL || '',
            primaryLanguage: 'Tamil',
            secondaryLanguages: 'English, Hindi',
            favoriteGenres: 'Melody, Acoustic',
            favoriteArtists: 'A.R. Rahman',
            theme: 'dark',
            discoveryBalance: 'balanced',
            backgroundPlayback: true,
            autoplay: true,
            audioQuality: 'high',
          });
        }
      } else {
        setUserProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const clearAuthError = () => {
    setAuthError(null);
  };

  const signIn = async () => {
    setAuthError(null);
    const result = await loginWithGoogle();
    if (result.error) {
      setAuthError(result.error);
    }
  };

  const signOutUser = async () => {
    try {
      await logoutUser();
      setUserProfile(null);
      setGuestMode(false);
      setAuthError(null);
    } catch (error) {
      console.error('Sign-out failed:', error);
      throw error;
    }
  };

  const continueAsGuest = () => {
    setGuestMode(true);
    setUserProfile({
      uid: 'guest-session',
      email: 'guest@viora.app',
      displayName: 'Guest Explorer',
      primaryLanguage: 'All',
      secondaryLanguages: '',
      favoriteGenres: 'All Genres',
      favoriteArtists: '',
      theme: 'dark',
      discoveryBalance: 'balanced',
      backgroundPlayback: true,
      autoplay: true,
      audioQuality: 'high',
    });
  };

  const updateProfile = async (updates: Partial<UserProfile>) => {
    if (!user && !guestMode) return;

    if (guestMode) {
      setUserProfile((prev) => (prev ? { ...prev, ...updates } : null));
      return;
    }

    if (user) {
      const userDocRef = doc(db, 'users', user.uid);
      try {
        const payload = {
          ...updates,
          uid: user.uid,
          updatedAt: serverTimestamp(),
        };
        await setDoc(userDocRef, payload, { merge: true });
        setUserProfile((prev) => (prev ? { ...prev, ...updates } : null));
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
      }
    }
  };

  const deleteUserData = async () => {
    if (user) {
      const userDocRef = doc(db, 'users', user.uid);
      try {
        await deleteDoc(userDocRef);
        await signOutUser();
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `users/${user.uid}`);
      }
    } else {
      setGuestMode(false);
      setUserProfile(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        userProfile,
        loading,
        guestMode,
        authError,
        clearAuthError,
        signIn,
        signOutUser,
        continueAsGuest,
        updateProfile,
        deleteUserData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
