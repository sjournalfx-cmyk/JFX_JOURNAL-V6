/**
 * Profile Storage Service - Supabase implementation
 */

import { UserProfile } from '@/lib/types';
import { supabase } from '@/lib/supabase/client';

export const getUserProfileDocRef = (userId: string) => {
  return {
    id: userId,
    type: 'profile-doc-ref',
  };
};

export const updateUserProfile = async (
  userId: string,
  profileData: Partial<UserProfile>
): Promise<void> => {
  const { error } = await supabase
    .from('profiles')
    .upsert({ ...profileData, uid: userId, updatedAt: new Date().toISOString() })
    .eq('uid', userId);

  if (error) throw error;
};

export const updateUserProfileAvatar = async (
  userId: string,
  photoURL: string
): Promise<void> => {
  await updateUserProfile(userId, { photoURL });
};

export const getUserProfile = async (userId: string): Promise<UserProfile | null> => {
  if (!userId) return null;

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('uid', userId)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null; // Not found
    console.error('Error fetching profile:', error.message || error);
    return null;
  }

  return data as UserProfile;
};

