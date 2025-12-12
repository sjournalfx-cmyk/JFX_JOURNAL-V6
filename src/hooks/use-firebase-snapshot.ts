
'use client';
import { useState, useEffect, useCallback } from 'react';
import { useLocalDoc, useLocalCollection } from './use-local-storage-data';

// Re-export localStorage hooks for backward compatibility
export function useDoc<T>(ref: any) {
  return useLocalDoc<T>(ref);
}

export function useCollection<T>(queryRef: any) {
  return useLocalCollection<T>(queryRef);
}
