import { useEffect, useState } from 'react';
import { useFirebase } from '../firebase';
import { getUserProfile } from '@/lib/storage/profile-storage-service';

export function useUserPreferences() {
  const { user } = useFirebase();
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
