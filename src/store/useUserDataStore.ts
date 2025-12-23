
import { create } from 'zustand';
import { UserProfile, Trade, Note, AppNotification } from '@/lib/types';
import { getUserProfile } from '@/lib/storage/profile-storage-service';

interface UserDataState {
  profile: UserProfile | null;
  trades: Trade[];
  notes: Note[];
  notifications: AppNotification[];
  isLoading: boolean;
  error: Error | null;
  setProfile: (profile: UserProfile | null) => void;
  fetchUserProfile: (uid: string) => Promise<void>;
  updateTrade: (updatedTrade: Trade) => void;
}

export const useUserDataStore = create<UserDataState>((set) => ({
  profile: null,
  trades: [],
  notes: [],
  notifications: [],
  isLoading: true,
  error: null,
  setProfile: (profile) => set({ profile }),
  fetchUserProfile: async (uid) => {
    set({ isLoading: true, error: null });
    try {
      const userProfile = await getUserProfile(uid);
      set({ profile: userProfile, isLoading: false });
    } catch (error) {
      console.error("Error fetching user profile:", error);
      set({ error: error instanceof Error ? error : new Error('Failed to fetch user profile.'), isLoading: false });
    }
  },
  updateTrade: (updatedTrade) => set((state) => ({
    trades: state.trades.map((trade) =>
      trade.id === updatedTrade.id ? updatedTrade : trade
    ),
  })),
}));