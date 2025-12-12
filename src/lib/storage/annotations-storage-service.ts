/**
 * Annotations Storage Service - localStorage implementation
 * Replaces Firebase annotations operations
 */

import { AnnotationData } from '@/lib/types';
import { storage, generateId } from './local-storage-service';

const STORAGE_KEY = 'jfx_annotations';

const annotationsStorage = {
  getAll: (userId: string): AnnotationData[] => {
    const all = storage.get<AnnotationData[]>(STORAGE_KEY, []) || [];
    return all.filter(a => a.userId === userId);
  },

  getById: (userId: string, id: string): AnnotationData | null => {
    const annotations = annotationsStorage.getAll(userId);
    return annotations.find(a => a.id === id) || null;
  },

  create: (userId: string, annotationData: Omit<AnnotationData, 'id' | 'userId' | 'createdAt' | 'updatedAt'>): string => {
    const all = storage.get<AnnotationData[]>(STORAGE_KEY, []) || [];
    const newAnnotation: AnnotationData = {
      ...annotationData,
      id: generateId(),
      userId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    all.push(newAnnotation);
    storage.set(STORAGE_KEY, all);
    return newAnnotation.id;
  },

  update: (userId: string, id: string, updates: Partial<AnnotationData>): void => {
    const all = storage.get<AnnotationData[]>(STORAGE_KEY, []) || [];
    const index = all.findIndex(a => a.id === id && a.userId === userId);
    if (index === -1) throw new Error(`Annotation with id ${id} not found`);
    
    all[index] = {
      ...all[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    storage.set(STORAGE_KEY, all);
  },

  delete: (userId: string, id: string): void => {
    const all = storage.get<AnnotationData[]>(STORAGE_KEY, []) || [];
    const filtered = all.filter(a => !(a.id === id && a.userId === userId));
    storage.set(STORAGE_KEY, filtered);
  },
};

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
  return annotationsStorage.create(userId, annotationData);
};

export const updateAnnotation = async (
  _firestore: any,
  userId: string,
  annotationId: string,
  annotationData: Partial<AnnotationData>
): Promise<void> => {
  annotationsStorage.update(userId, annotationId, annotationData);
};

export const deleteAnnotation = async (
  _firestore: any,
  userId: string,
  annotationId: string
): Promise<void> => {
  annotationsStorage.delete(userId, annotationId);
};

export const getUserAnnotations = (userId: string): AnnotationData[] => {
  return annotationsStorage.getAll(userId);
};
