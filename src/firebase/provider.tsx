
'use client';

import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import { FirebaseApp } from 'firebase/app';
import { getAuth, Auth, onAuthStateChanged, User } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import { useLocalDoc, useLocalCollection } from '@/hooks/use-local-storage-data';

interface FirebaseContextValue {
  firebaseApp: FirebaseApp | null;
  auth: Auth | null;
  firestore: Firestore | null;
  user: User | null;
  isLoading: boolean;
}

const FirebaseContext = createContext<FirebaseContextValue>({
    firebaseApp: null,
    auth: null,
    firestore: null,
    user: null,
    isLoading: true,
});

interface FirebaseProviderProps {
    children: React.ReactNode;
    firebaseApp: FirebaseApp;
    firestore: Firestore;
    auth: Auth;
}

export const FirebaseProvider: React.FC<FirebaseProviderProps> = ({ children, firebaseApp, firestore, auth }) => {
  const [user, setUser] = useState<User | null>(() => auth.currentUser);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [auth]);

  const value = useMemo(() => ({
    firebaseApp,
    auth,
    firestore,
    user,
    isLoading
  }), [firebaseApp, auth, firestore, user, isLoading]);

  return (
    <FirebaseContext.Provider value={value}>
      {!isLoading && children}
    </FirebaseContext.Provider>
  );
};

export const useFirebase = () => {
  const context = useContext(FirebaseContext);
  if (context === undefined) {
    throw new Error('useFirebase must be used within a FirebaseProvider');
  }
  return context;
};

export const useAuth = () => {
  const { auth, user, isLoading } = useFirebase();
  return { auth, user, isLoading };
};

export const useFirestore = () => {
  const { firestore } = useFirebase();
  return firestore;
};

// MIGRATED TO LOCALSTORAGE
export function useDoc<T>(ref: any) {
  return useLocalDoc<T>(ref);
}

// MIGRATED TO LOCALSTORAGE
export function useCollection<T>(queryRef: any) {
  const result = useLocalCollection<T>(queryRef);
  return {
    ...result,
    data: result.data || [],
    refetch: () => {
      // Trigger re-render by dispatching storage event
      window.dispatchEvent(new Event('localStorageUpdate'));
    },
  };
}

export function useMemoFirebase<T>(factory: () => T, deps: any[]): T {
    // eslint-disable-next-line react-hooks/exhaustive-deps
    return useMemo(factory, deps);
}
