
'use client';

import React, { useEffect, useReducer } from 'react';
import { useFirebase } from '../firebase/provider';
import { UserProfile, Trade, AppNotification, Note } from '../lib/types';
import { useUserDataStore } from './useUserDataStore';
import { getUserProfile } from '@/lib/storage/profile-storage-service';
import { getUserTrades } from '@/lib/storage/trading-storage-service';
import { getUserNotes } from '@/lib/storage/notes-storage-service';
import { getUserNotifications } from '@/lib/storage/notification-storage-service';

const loadingReducer = (state: Record<string, boolean>, action: { type: string; payload: boolean }) => {
  return { ...state, [action.type]: action.payload };
};

export const UserDataProvider = ({ children }: { children: React.ReactNode }) => {
  const { user } = useFirebase();
  const [loadingStates, dispatchLoading] = useReducer(loadingReducer, {
      profile: true,
      trades: true,
      notes: true,
      notifications: true,
  });

  useEffect(() => {
    const allLoaded = Object.values(loadingStates).every(status => status === false);
    useUserDataStore.setState({ isLoading: !allLoaded });
  }, [loadingStates]);

  // Load data from localStorage
  useEffect(() => {
    if (!user) {
      useUserDataStore.setState({ 
        isLoading: false, 
        profile: null, 
        trades: [], 
        notes: [], 
        notifications: [] 
      });
      Object.keys(loadingStates).forEach(key => dispatchLoading({ type: key, payload: false }));
      return;
    }

    useUserDataStore.setState({ isLoading: true, error: null });
    Object.keys(loadingStates).forEach(key => dispatchLoading({ type: key, payload: true }));

    try {
      // Load profile
      const profile = getUserProfile(user.uid);
      if (profile) {
        // Force plan to 'premium' for all users - all features unlocked
        profile.plan = 'premium';
      }
      useUserDataStore.setState({ profile });
      dispatchLoading({ type: 'profile', payload: false });

      // Load trades
      const trades = getUserTrades(user.uid);
      // Sort by dateTime descending with safe date parsing
      const sortedTrades = [...(trades || [])].sort((a, b) => {
        try {
          const aTime = a.dateTime ? new Date(a.dateTime).getTime() : 0;
          const bTime = b.dateTime ? new Date(b.dateTime).getTime() : 0;
          if (isNaN(aTime)) return 1; // Invalid dates go to end
          if (isNaN(bTime)) return -1;
          return bTime - aTime;
        } catch {
          return 0; // If date parsing fails, maintain order
        }
      });
      useUserDataStore.setState({ trades: sortedTrades });
      dispatchLoading({ type: 'trades', payload: false });

      // Load notes
      const notes = getUserNotes(user.uid);
      // Sort by updatedAt descending, pinned first with safe date parsing
      const sortedNotes = [...(notes || [])].sort((a, b) => {
        if (a.isPinned && !b.isPinned) return -1;
        if (!a.isPinned && b.isPinned) return 1;
        try {
          const aDate = a.updatedAt ? new Date(a.updatedAt).getTime() : (a.date ? new Date(a.date).getTime() : 0);
          const bDate = b.updatedAt ? new Date(b.updatedAt).getTime() : (b.date ? new Date(b.date).getTime() : 0);
          if (isNaN(aDate)) return 1; // Invalid dates go to end
          if (isNaN(bDate)) return -1;
          return bDate - aDate;
        } catch {
          return 0; // If date parsing fails, maintain order
        }
      });
      useUserDataStore.setState({ notes: sortedNotes });
      dispatchLoading({ type: 'notes', payload: false });

      // Load notifications
      const notifications = getUserNotifications(user.uid);
      useUserDataStore.setState({ notifications });
      dispatchLoading({ type: 'notifications', payload: false });
    } catch (error: any) {
      const errorMessage = error?.message || error?.toString() || 'Error loading user data';
      console.error('Error loading user data:', error);
      useUserDataStore.setState({ 
        error: error instanceof Error ? error : new Error(errorMessage), 
        isLoading: false 
      });
      Object.keys(loadingStates).forEach(key => dispatchLoading({ type: key, payload: false }));
    }
  }, [user]);

  // Listen for localStorage changes
  useEffect(() => {
    if (!user) return;

    const handleStorageChange = () => {
      try {
        // Reload all data when storage changes
        const profile = getUserProfile(user.uid);
        if (profile) {
          profile.plan = 'premium';
        }
        useUserDataStore.setState({ profile });

        const trades = getUserTrades(user.uid);
        const sortedTrades = [...trades].sort((a, b) => {
          const aTime = a.dateTime ? new Date(a.dateTime).getTime() : 0;
          const bTime = b.dateTime ? new Date(b.dateTime).getTime() : 0;
          return bTime - aTime;
        });
        useUserDataStore.setState({ trades: sortedTrades });

        const notes = getUserNotes(user.uid);
        const sortedNotes = [...notes].sort((a, b) => {
          if (a.isPinned && !b.isPinned) return -1;
          if (!a.isPinned && b.isPinned) return 1;
          const aDate = a.updatedAt ? new Date(a.updatedAt).getTime() : (a.date ? new Date(a.date).getTime() : 0);
          const bDate = b.updatedAt ? new Date(b.updatedAt).getTime() : (b.date ? new Date(b.date).getTime() : 0);
          return bDate - aDate;
        });
        useUserDataStore.setState({ notes: sortedNotes });

        const notifications = getUserNotifications(user.uid);
        useUserDataStore.setState({ notifications });
      } catch (error) {
        console.error('Error refreshing data from storage:', error);
      }
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('localStorageUpdate', handleStorageChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('localStorageUpdate', handleStorageChange);
    };
  }, [user]);

  return <>{children}</>;
};

export { useUserDataStore };
