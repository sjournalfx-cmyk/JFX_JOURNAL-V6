
'use client';

import React, { useEffect, useReducer, useMemo } from 'react';
import { useSupabase } from '@/lib/supabase/provider';
import { UserProfile, Trade, AppNotification, Note } from '../lib/types';
import { useUserDataStore } from './useUserDataStore';
import { getUserProfile } from '@/lib/storage/profile-storage-service';
import { getUserTrades } from '@/lib/storage/trading-storage-service';
import { getUserNotes } from '@/lib/storage/notes-storage-service';
import { getUserNotifications } from '@/lib/storage/notification-storage-service';
import { getMillis } from '@/lib/trading-utils';
import { supabase } from '@/lib/supabase/client';

const LOADING_KEYS = ['profile', 'trades', 'notes', 'notifications'];

const loadingReducer = (state: Record<string, boolean>, action: { type: string; payload: boolean }) => {
  return { ...state, [action.type]: action.payload };
};

export const UserDataProvider = ({ children }: { children: React.ReactNode }) => {
  const { user: supabaseUser } = useSupabase();
  // Map Supabase user to Firebase-like user structure for backwards compatibility
  const user = useMemo(() => supabaseUser ? { uid: supabaseUser.id } : null, [supabaseUser]);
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

  // Load data from Supabase
  useEffect(() => {
    if (!user) {
      useUserDataStore.setState({
        isLoading: false,
        profile: null,
        trades: [],
        notes: [],
        notifications: []
      });
      LOADING_KEYS.forEach(key => dispatchLoading({ type: key, payload: false }));
      return;
    }

    const loadData = async () => {
      useUserDataStore.setState({ isLoading: true, error: null });
      LOADING_KEYS.forEach(key => dispatchLoading({ type: key, payload: true }));

      try {
        // Load profile
        const profile = await getUserProfile(user.uid);
        if (profile) {
          profile.plan = 'premium';
        }
        useUserDataStore.setState({ profile });
        dispatchLoading({ type: 'profile', payload: false });

        // Load trades
        const trades = await getUserTrades(user.uid);
        const sortedTrades = [...(trades || [])].sort((a, b) => {
          return getMillis(b.dateTime) - getMillis(a.dateTime);
        });
        useUserDataStore.setState({ trades: sortedTrades });
        dispatchLoading({ type: 'trades', payload: false });

        // Load notes
        const notes = await getUserNotes(user.uid);
        const sortedNotes = [...(notes || [])].sort((a, b) => {
          if (a.isPinned && !b.isPinned) return -1;
          if (!a.isPinned && b.isPinned) return 1;
          const aDate = a.updatedAt || a.date;
          const bDate = b.updatedAt || b.date;
          return getMillis(bDate) - getMillis(aDate);
        });
        useUserDataStore.setState({ notes: sortedNotes });
        dispatchLoading({ type: 'notes', payload: false });

        // Load notifications
        const notifications = await getUserNotifications(user.uid);
        useUserDataStore.setState({ notifications });
        dispatchLoading({ type: 'notifications', payload: false });
      } catch (error: any) {
        const errorMessage = error?.message || error?.toString() || 'Error loading user data';
        console.error('Error loading user data:', error);
        useUserDataStore.setState({
          error: error instanceof Error ? error : new Error(errorMessage),
          isLoading: false
        });
        LOADING_KEYS.forEach(key => dispatchLoading({ type: key, payload: false }));
      }
    };

    loadData();
  }, [user]);

  // Real-time subscriptions
  useEffect(() => {
    if (!user) return;

    const tradesSubscription = supabase
      .channel('trades-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'trades', filter: `userId=eq.${user.uid}` }, async () => {
        const trades = await getUserTrades(user.uid);
        const sortedTrades = [...trades].sort((a, b) => getMillis(b.dateTime) - getMillis(a.dateTime));
        useUserDataStore.setState({ trades: sortedTrades });
      })
      .subscribe();

    const notesSubscription = supabase
      .channel('notes-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notes', filter: `userId=eq.${user.uid}` }, async () => {
        const notes = await getUserNotes(user.uid);
        const sortedNotes = [...notes].sort((a, b) => {
          if (a.isPinned && !b.isPinned) return -1;
          if (!a.isPinned && b.isPinned) return 1;
          const aDate = a.updatedAt || a.date;
          const bDate = b.updatedAt || b.date;
          return getMillis(bDate) - getMillis(aDate);
        });
        useUserDataStore.setState({ notes: sortedNotes });
      })
      .subscribe();

    const profileSubscription = supabase
      .channel('profile-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles', filter: `uid=eq.${user.uid}` }, async () => {
        const profile = await getUserProfile(user.uid);
        if (profile) profile.plan = 'premium';
        useUserDataStore.setState({ profile });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(tradesSubscription);
      supabase.removeChannel(notesSubscription);
      supabase.removeChannel(profileSubscription);
    };
  }, [user]);

  return <>{children}</>;
};

export { useUserDataStore };

