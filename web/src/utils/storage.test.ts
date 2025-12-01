import { describe, it, expect, beforeEach } from 'vitest';
import { saveNote, getNote, getAllNotes, deleteNote, clearAllData } from './storage';
import type { Note } from '../types';

// Mock note for testing
const createMockNote = (id: string): Note => ({
  id,
  title: `Test Note ${id}`,
  audioBlob: new Blob(['test audio'], { type: 'audio/webm' }),
  audioUrl: null,
  transcription: 'This is a test transcription.',
  summary: 'Test summary.',
  tags: ['test'],
  folderId: null,
  duration: 10,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  waveformData: [0.5, 0.6, 0.7, 0.8],
  isStarred: false,
  transcriptionConfidence: 'high',
});

describe('Storage', () => {
  beforeEach(async () => {
    await clearAllData();
  });

  it('should save and retrieve a note', async () => {
    const note = createMockNote('test-1');
    await saveNote(note);
    
    const retrieved = await getNote('test-1');
    expect(retrieved).not.toBeNull();
    expect(retrieved?.title).toBe('Test Note test-1');
    expect(retrieved?.transcription).toBe('This is a test transcription.');
  });

  it('should get all notes', async () => {
    await saveNote(createMockNote('test-1'));
    await saveNote(createMockNote('test-2'));
    
    const notes = await getAllNotes();
    expect(notes.length).toBe(2);
  });

  it('should delete a note', async () => {
    await saveNote(createMockNote('test-1'));
    await deleteNote('test-1');
    
    const retrieved = await getNote('test-1');
    expect(retrieved).toBeNull();
  });

  it('should persist notes after reload simulation', async () => {
    const note = createMockNote('persist-test');
    await saveNote(note);
    
    // Simulate page reload by getting fresh data
    const notes = await getAllNotes();
    expect(notes.length).toBeGreaterThan(0);
    expect(notes.find(n => n.id === 'persist-test')).toBeDefined();
  });
});
