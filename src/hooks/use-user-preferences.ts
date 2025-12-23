import { useEffect, useState } from 'react';
import { useSupabase } from '@/lib/supabase/provider';
import { getUserProfile } from '@/lib/storage/profile-storage-service';

export function useUserPreferences() {
  const { user: supabaseUser } = useSupabase();
  const user = supabaseUser ? { uid: supabaseUser.id } : null;
  const [currency, setCurrency] = useState('USD');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (user) {
      const profile = getUserProfile(user.uid);
      if (profile?.currency) {
        setCurrency(profile.currency);
      }
      setIsLoading(false);
    }
  }, [user]);

  return { currency, isLoading };
}
