/**
 * Annotations Storage Service - Supabase implementation
 */

import { AnnotationData } from '@/lib/types';
import { supabase } from '@/lib/supabase/client';

export const getUserAnnotationsQuery = (_firestore: any, userId: string) => {
  return {
    userId,
    type: 'annotations-query',
  };
};

export const saveAnnotation = async (
  _firestore: any,
  userId: string,
  annotationData: Omit<AnnotationData, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
): Promise<string> => {
  const { data, error } = await supabase
    .from('annotations')
    .insert([{ ...annotationData, userId }])
    .select()
    .single();

  if (error) throw error;
  return data.id;
};

export const updateAnnotation = async (
  _firestore: any,
  userId: string,
  annotationId: string,
  annotationData: Partial<AnnotationData>
): Promise<void> => {
  const { error } = await supabase
    .from('annotations')
    .update({ ...annotationData, updatedAt: new Date().toISOString() })
    .eq('id', annotationId)
    .eq('userId', userId);

  if (error) throw error;
};

export const deleteAnnotation = async (
  _firestore: any,
  userId: string,
  annotationId: string
): Promise<void> => {
  const { error } = await supabase
    .from('annotations')
    .delete()
    .eq('id', annotationId)
    .eq('userId', userId);

  if (error) throw error;
};

export const getUserAnnotations = async (userId: string): Promise<AnnotationData[]> => {
  if (!userId) return [];

  const { data, error } = await supabase
    .from('annotations')
    .select('*')
    .eq('userId', userId)
    .order('updatedAt', { ascending: false });

  if (error) {
    console.error('Error fetching annotations:', error);
    return [];
  }

  return data as AnnotationData[];
};

