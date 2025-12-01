import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import type { Note, Folder } from '../types';
import * as storage from '../utils/storage';
import { updateSearchIndex } from '../utils/search';
import { ACADEMIC_CATEGORIES, type CategoryName } from '../utils/topicDetection';

export function useNotes() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [, setFolders] = useState<Folder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Track audio URLs for cleanup to prevent memory leaks
  const audioUrlsRef = useRef<Set<string>>(new Set());

  // Helper to revoke all tracked audio URLs
  const revokeAllAudioUrls = useCallback(() => {
    audioUrlsRef.current.forEach(url => {
      storage.revokeAudioUrl(url);
    });
    audioUrlsRef.current.clear();
  }, []);

  // Load all notes on mount
  const loadNotes = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      // Revoke old URLs before loading new notes to prevent memory leak
      revokeAllAudioUrls();
      
      const loadedNotes = await storage.getAllNotes();
      
      // Track new audio URLs
      loadedNotes.forEach(note => {
        if (note.audioUrl) {
          audioUrlsRef.current.add(note.audioUrl);
        }
      });
      
      setNotes(loadedNotes);
      updateSearchIndex(loadedNotes);
    } catch (err) {
      setError('Failed to load notes');
      console.error('Error loading notes:', err);
    } finally {
      setIsLoading(false);
    }
  }, [revokeAllAudioUrls]);

  // Load folders
  const loadFolders = useCallback(async () => {
    try {
      const loadedFolders = await storage.getAllFolders();
      setFolders(loadedFolders);
    } catch (err) {
      console.error('Error loading folders:', err);
    }
  }, []);

  useEffect(() => {
    loadNotes();
    loadFolders();
    
    // Cleanup: revoke all audio URLs on unmount to prevent memory leak
    return () => {
      revokeAllAudioUrls();
    };
  }, [loadNotes, loadFolders, revokeAllAudioUrls]);

  // Save a new note
  const saveNote = useCallback(async (note: Note): Promise<void> => {
    try {
      await storage.saveNote(note);
      
      // Track new audio URL
      if (note.audioUrl) {
        audioUrlsRef.current.add(note.audioUrl);
      }
      
      setNotes(prev => {
        const updated = [note, ...prev];
        updateSearchIndex(updated);
        return updated;
      });
    } catch (err) {
      setError('Failed to save note');
      throw err;
    }
  }, []);

  // Update an existing note - FIXED: Find note first, then update state and storage
  const updateNote = useCallback(async (id: string, updates: Partial<Note>): Promise<void> => {
    console.log('updateNote called with id:', id, 'updates:', Object.keys(updates));
    setError(null);
    
    // Step 1: Find existing note from current state synchronously
    // Use a promise to get current notes state reliably
    const existingNote = await new Promise<Note | undefined>((resolve) => {
      setNotes(prev => {
        const found = prev.find(n => n.id === id);
        resolve(found);
        return prev; // Don't modify state yet
      });
    });
    
    if (!existingNote) {
      const errorMsg = `Note not found: ${id}`;
      console.error('Note not found! ID:', id);
      setError(errorMsg);
      throw new Error(errorMsg);
    }
    
    // Step 2: Create updated note object
    const updatedNote: Note = { 
      ...existingNote, 
      ...updates, 
      updatedAt: new Date().toISOString() 
    };
    
    // Step 3: Save to storage first (source of truth)
    try {
      console.log('Saving to storage...');
      await storage.saveNote(updatedNote);
      console.log('Note saved to storage successfully!');
    } catch (err) {
      console.error('Failed to save note to storage:', err);
      setError('Failed to save note');
      throw err;
    }
    
    // Step 4: Update state after successful storage save
    setNotes(prev => {
      console.log('Updating note in state');
      const updated = prev.map(note => note.id === id ? updatedNote : note);
      updateSearchIndex(updated);
      return updated;
    });
  }, []);

  const bulkUpdateNotes = useCallback(async (updatedNotes: Note[]) => {
    try {
      setError(null);
      
      // Save all notes to storage
      for (const note of updatedNotes) {
        await storage.saveNote(note);
      }
      
      // Update state
      setNotes(updatedNotes);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update notes';
      setError(message);
      throw err;
    }
  }, []);

  // Delete a note
  const deleteNote = useCallback(async (id: string): Promise<void> => {
    try {
      // Revoke audio URL before deleting and remove from tracking
      const note = notes.find(n => n.id === id);
      if (note?.audioUrl) {
        storage.revokeAudioUrl(note.audioUrl);
        audioUrlsRef.current.delete(note.audioUrl);
      }
      
      await storage.deleteNote(id);
      setNotes(prev => {
        const updated = prev.filter(note => note.id !== id);
        updateSearchIndex(updated);
        return updated;
      });
    } catch (err) {
      setError('Failed to delete note');
      throw err;
    }
  }, [notes]);

  // Toggle star
  const toggleStar = useCallback(async (id: string): Promise<void> => {
    const note = notes.find(n => n.id === id);
    if (note) {
      await updateNote(id, { isStarred: !note.isStarred });
    }
  }, [notes, updateNote]);

  // Get note by ID
  const getNote = useCallback(async (id: string): Promise<Note | null> => {
    // First check local state
    const localNote = notes.find(n => n.id === id);
    if (localNote) return localNote;
    
    // Otherwise fetch from storage
    return storage.getNote(id);
  }, [notes]);

  // Filtered notes
  const starredNotes = notes.filter(n => n.isStarred);
  const recentNotes = notes.slice(0, 10);
  const longNotes = notes.filter(n => n.duration > 60).slice(0, 10);

  // Group notes by category (Netflix-style)
  const notesByCategory = useMemo(() => {
    const grouped: Record<CategoryName, Note[]> = {} as Record<CategoryName, Note[]>;
    
    // Initialize all categories
    Object.keys(ACADEMIC_CATEGORIES).forEach(category => {
      grouped[category as CategoryName] = [];
    });

    // Group notes into their categories
    notes.forEach(note => {
      const category = note.category as CategoryName;
      if (category && grouped[category]) {
        grouped[category].push(note);
      }
    });

    return grouped;
  }, [notes]);

  // Get categories that have notes (for Netflix-style rows)
  const categoriesWithNotes = useMemo(() => {
    return (Object.keys(ACADEMIC_CATEGORIES) as CategoryName[])
      .filter(category => notesByCategory[category]?.length > 0)
      .map(category => ({
        name: category,
        notes: notesByCategory[category],
        info: ACADEMIC_CATEGORIES[category],
      }));
  }, [notesByCategory]);

  // Save folder
  const saveFolder = useCallback(async (folder: Folder): Promise<void> => {
    await storage.saveFolder(folder);
    setFolders(prev => [folder, ...prev]);
  }, []);

  // Delete folder
  const deleteFolder = useCallback(async (id: string): Promise<void> => {
    await storage.deleteFolder(id);
    setFolders(prev => prev.filter(f => f.id !== id));
    
    // Move notes from deleted folder to uncategorized
    const notesInFolder = notes.filter(n => n.folderId === id);
    for (const note of notesInFolder) {
      await updateNote(note.id, { folderId: null });
    }
  }, [notes, updateNote]);

  return {
    notes,
    isLoading,
    error,
    saveNote,
    updateNote,
    bulkUpdateNotes,
    deleteNote,
    toggleStar,
    getNote,
    starredNotes,
    recentNotes,
    longNotes,
    notesByCategory,
    categoriesWithNotes,
    saveFolder,
    deleteFolder,
    refresh: loadNotes,
  };
}
