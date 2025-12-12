/**
 * Profile Storage Service - localStorage implementation
 * Replaces Firebase profile operations
 */

import { UserProfile } from '@/lib/types';
import { profileStorage } from './local-storage-service';

export const getUserProfileDocRef = (_firestore: any, userId: string) => {
  return {
    id: userId,
    type: 'profile-doc-ref',
  };
};

export const updateUserProfile = async (
  _firestore: any,
  userId: string,
  profileData: Partial<UserProfile>
): Promise<void> => {
  const current = profileStorage.get() || { uid: userId };
  profileStorage.set({
    ...current,
    ...profileData,
    uid: userId,
  });
};

export const updateUserProfileAvatar = async (
  _firestore: any,
  userId: string,
  photoURL: string
): Promise<void> => {
  await updateUserProfile(_firestore, userId, { photoURL });
};

export const getUserProfile = (userId: string): UserProfile | null => {
  const profile = profileStorage.get();
  if (!profile || profile.uid !== userId) return null;
  return profile as UserProfile;
};
