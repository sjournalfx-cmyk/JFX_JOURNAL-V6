'use client';
import React, { useState, useEffect } from 'react';
import Notes from '@/components/Notes';
import { Note } from '@/lib/types';
import { useFirebase } from '@/firebase';
import { useAuth } from '@/firebase/provider';
import { getDocs } from 'firebase/firestore';
import {
  getUserNotesQuery,
  createNote,
  updateNote,
  deleteNote
} from '@/lib/firebase/notes-service';
import { Loader2 } from 'lucide-react';
import { useTheme } from '@/hooks/use-theme';

const NotesPage = () => {
  const firebase = useFirebase();
  const { user: currentUser } = useAuth();
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const { theme, isDark } = useTheme();

  // Fetch notes from localStorage
  useEffect(() => {
    const fetchNotes = async () => {
      if (!currentUser?.uid) {
        setNotes([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const { getUserNotes } = await import('@/lib/storage/notes-storage-service');
        const fetchedNotes = await getUserNotes(currentUser.uid);
        setNotes(fetchedNotes);
      } catch (error) {
        console.error('Error fetching notes:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchNotes();

    // Listen for storage updates
    const handleStorageUpdate = () => {
      fetchNotes();
    };
    window.addEventListener('localStorageUpdate', handleStorageUpdate);
    window.addEventListener('storage', handleStorageUpdate);

    return () => {
      window.removeEventListener('localStorageUpdate', handleStorageUpdate);
      window.removeEventListener('storage', handleStorageUpdate);
    };
  }, [currentUser]);

  const handleUpdateNotes = async (updatedNotes: Note[]) => {
    if (!firebase.db || !currentUser?.uid) return;

    try {
      // Determine what changed
      const oldNoteIds = new Set(notes.map(n => n.id));
      const newNoteIds = new Set(updatedNotes.map(n => n.id));

      // Handle deletions
      for (const note of notes) {
        if (!newNoteIds.has(note.id)) {
          await deleteNote(firebase.db, currentUser.uid, note.id);
        }
      }

      // Handle additions and updates
      for (const note of updatedNotes) {
        if (!note.id || note.id === 'new') {
          // New note
          const { id, ...noteData } = note;
          const newId = await createNote(firebase.db, currentUser.uid, noteData);
          note.id = newId;
        } else if (oldNoteIds.has(note.id)) {
          // Existing note - check if it changed
          const oldNote = notes.find(n => n.id === note.id);
          if (JSON.stringify(oldNote) !== JSON.stringify(note)) {
            const { id, ...noteData } = note;
            await updateNote(firebase.db, currentUser.uid, id, noteData);
          }
        }
      }

      setNotes(updatedNotes);
    } catch (error) {
      console.error('Error updating notes:', error);
    }
  };

  if (loading) {
    return (
      <div className="h-full w-full flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading notes...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full">
      <Notes
        theme={theme}
        isDarkMode={isDark}
        notes={notes}
        onUpdateNotes={handleUpdateNotes}
      />
    </div>
  );
};

export default NotesPage;
