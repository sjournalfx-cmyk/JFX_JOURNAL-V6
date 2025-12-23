'use client';
import React, { useState, useEffect } from 'react';
import Notes from '@/components/Notes';
import { Note } from '@/lib/types';
import { useSupabase } from '@/lib/supabase/provider';
import {
  createNote,
  updateNote,
  deleteNote,
  getUserNotes
} from '@/lib/storage/notes-storage-service';
import { Loader2 } from 'lucide-react';
import { useTheme } from '@/hooks/use-theme';

const NotesPage = () => {
  const { user: currentUser } = useSupabase();
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const { theme, isDark } = useTheme();

  // Fetch notes from localStorage
  useEffect(() => {
    const fetchNotes = async () => {
      if (!currentUser?.id) {
        setNotes([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const fetchedNotes = await getUserNotes(currentUser.id);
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
  }, [currentUser?.id]);

  const handleUpdateNotes = async (updatedNotes: Note[]) => {
    if (!currentUser?.id) return;

    try {
      // Determine what changed
      const oldNoteIds = new Set(notes.map(n => n.id));
      const newNoteIds = new Set(updatedNotes.map(n => n.id));

      // Handle deletions
      for (const note of notes) {
        if (!newNoteIds.has(note.id)) {
          await deleteNote(null, currentUser.id, note.id);
        }
      }

      // Handle additions and updates
      for (const note of updatedNotes) {
        if (!note.id || note.id === 'new' || note.id.length > 15) { // Date.now().toString() is long
          // New note
          const { id, ...noteData } = note;
          const newId = await createNote(null, currentUser.id, noteData);
          note.id = newId;
        } else if (oldNoteIds.has(note.id)) {
          // Existing note - check if it changed
          const oldNote = notes.find(n => n.id === note.id);
          if (JSON.stringify(oldNote) !== JSON.stringify(note)) {
            const { id, ...noteData } = note;
            await updateNote(null, currentUser.id, id, noteData);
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
