import localforage from 'localforage';
import type { Note, Folder } from '../types';

// Configure localforage instances with IndexedDB driver
const notesStore = localforage.createInstance({
  name: 'echovault',
  storeName: 'notes',
  driver: localforage.INDEXEDDB,
});

const audioStore = localforage.createInstance({
  name: 'echovault',
  storeName: 'audio',
  driver: localforage.INDEXEDDB,
});

const foldersStore = localforage.createInstance({
  name: 'echovault',
  storeName: 'folders',
  driver: localforage.INDEXEDDB,
});

// Audio data structure for reliable storage
interface StoredAudio {
  data: ArrayBuffer;
  type: string;
  size: number;
}

// Convert Blob to ArrayBuffer for reliable IndexedDB storage
async function blobToStoredAudio(blob: Blob): Promise<StoredAudio> {
  const arrayBuffer = await blob.arrayBuffer();
  return {
    data: arrayBuffer,
    type: blob.type || 'audio/webm',
    size: blob.size,
  };
}

// Convert stored audio back to Blob
function storedAudioToBlob(stored: StoredAudio): Blob {
  return new Blob([stored.data], { type: stored.type });
}

// Notes CRUD
export async function saveNote(note: Note): Promise<void> {
  try {
    // Save audio blob separately (converted to ArrayBuffer for reliability)
    if (note.audioBlob) {
      console.log('Saving audio blob, size:', note.audioBlob.size);
      const storedAudio = await blobToStoredAudio(note.audioBlob);
      await audioStore.setItem(note.id, storedAudio);
      console.log('Audio saved successfully');
    }
    
    // Save note metadata (without blob and audioUrl)
    const noteData = { 
      ...note, 
      audioBlob: null, 
      audioUrl: null // Don't store URLs, they're regenerated on load
    };
    await notesStore.setItem(note.id, noteData);
    console.log('Note metadata saved for:', note.id);
  } catch (error) {
    console.error('Error saving note:', error);
    throw new Error(`Failed to save note: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

export async function getNote(id: string): Promise<Note | null> {
  try {
    const note = await notesStore.getItem<Note>(id);
    if (!note) return null;
    
    // Retrieve and convert stored audio
    const storedAudio = await audioStore.getItem<StoredAudio>(id);
    let audioBlob: Blob | null = null;
    
    if (storedAudio && storedAudio.data) {
      audioBlob = storedAudioToBlob(storedAudio);
    }
    
    return {
      ...note,
      audioBlob,
      audioUrl: audioBlob ? URL.createObjectURL(audioBlob) : null,
    };
  } catch (error) {
    console.error('Error getting note:', error);
    return null;
  }
}

export async function getAllNotes(): Promise<Note[]> {
  try {
    const notes: Note[] = [];
    
    await notesStore.iterate<Note, void>((value, key) => {
      notes.push({ ...value, id: key });
    });
    
    // Load audio for each note
    const notesWithAudio = await Promise.all(
      notes.map(async (note) => {
        try {
          const storedAudio = await audioStore.getItem<StoredAudio>(note.id);
          let audioBlob: Blob | null = null;
          
          if (storedAudio && storedAudio.data) {
            audioBlob = storedAudioToBlob(storedAudio);
          }
          
          return {
            ...note,
            audioBlob,
            audioUrl: audioBlob ? URL.createObjectURL(audioBlob) : null,
          };
        } catch (audioError) {
          console.warn('Error loading audio for note:', note.id, audioError);
          return {
            ...note,
            audioBlob: null,
            audioUrl: null,
          };
        }
      })
    );
    
    // Sort by createdAt descending
    return notesWithAudio.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  } catch (error) {
    console.error('Error getting all notes:', error);
    return [];
  }
}

export async function updateNote(id: string, updates: Partial<Note>): Promise<void> {
  try {
    const existing = await notesStore.getItem<Note>(id);
    if (!existing) throw new Error('Note not found');
    
    // Handle audio blob update - convert to ArrayBuffer for storage
    if (updates.audioBlob !== undefined) {
      if (updates.audioBlob) {
        const storedAudio = await blobToStoredAudio(updates.audioBlob);
        await audioStore.setItem(id, storedAudio);
      } else {
        await audioStore.removeItem(id);
      }
    }
    
    const updated = {
      ...existing,
      ...updates,
      audioBlob: null, // Don't store blob in metadata
      audioUrl: null, // Don't store URL in metadata
      updatedAt: new Date().toISOString(),
    };
    
    await notesStore.setItem(id, updated);
  } catch (error) {
    console.error('Error updating note:', error);
    throw error;
  }
}

export async function deleteNote(id: string): Promise<void> {
  await notesStore.removeItem(id);
  await audioStore.removeItem(id);
}

// Folders CRUD
export async function saveFolder(folder: Folder): Promise<void> {
  await foldersStore.setItem(folder.id, folder);
}

export async function getAllFolders(): Promise<Folder[]> {
  const folders: Folder[] = [];
  
  await foldersStore.iterate<Folder, void>((value, key) => {
    folders.push({ ...value, id: key });
  });
  
  return folders.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function deleteFolder(id: string): Promise<void> {
  await foldersStore.removeItem(id);
}

// Cleanup function for audio URLs
export function revokeAudioUrl(url: string | null): void {
  if (url) {
    URL.revokeObjectURL(url);
  }
}

// Clear all data (for testing)
export async function clearAllData(): Promise<void> {
  await notesStore.clear();
  await audioStore.clear();
  await foldersStore.clear();
}
