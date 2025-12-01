/**
 * Export and Import utilities for EchoVault notes
 */

import * as storage from './storage';
import type { Note } from '../types';

export interface ExportedNote {
  id: string;
  title: string;
  transcription: string;
  summary: string;
  tags: string[];
  category?: string;
  difficulty?: string;
  studyTime?: number;
  keyTopics?: string[];
  duration: number;
  createdAt: string;
  updatedAt: string;
  isStarred: boolean;
  transcriptionConfidence: string;
  speakerCount?: number;
  // Audio is base64 encoded
  audioData?: string;
  audioType?: string;
}

export interface ExportData {
  version: string;
  exportedAt: string;
  noteCount: number;
  notes: ExportedNote[];
}

/**
 * Convert a Blob to base64 string
 */
async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // Remove the data URL prefix (e.g., "data:audio/webm;base64,")
      const base64 = result.split(',')[1] || result;
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * Export all notes to a JSON file
 * @param includeAudio - Whether to include audio data (makes file much larger)
 */
export async function exportNotes(
  includeAudio: boolean = false,
  onProgress?: (current: number, total: number) => void
): Promise<void> {
  const notes = await storage.getAllNotes();
  
  const exportedNotes: ExportedNote[] = [];
  
  for (let i = 0; i < notes.length; i++) {
    const note = notes[i];
    onProgress?.(i + 1, notes.length);
    
    const exportedNote: ExportedNote = {
      id: note.id,
      title: note.title,
      transcription: note.transcription,
      summary: note.summary,
      tags: note.tags,
      category: note.category,
      difficulty: note.difficulty,
      studyTime: note.studyTime,
      keyTopics: note.keyTopics,
      duration: note.duration,
      createdAt: note.createdAt,
      updatedAt: note.updatedAt,
      isStarred: note.isStarred,
      transcriptionConfidence: note.transcriptionConfidence,
      speakerCount: note.speakerCount,
    };
    
    // Include audio if requested and available
    if (includeAudio && note.audioBlob) {
      try {
        exportedNote.audioData = await blobToBase64(note.audioBlob);
        exportedNote.audioType = note.audioBlob.type;
      } catch (error) {
        console.warn(`Failed to export audio for note ${note.id}:`, error);
      }
    }
    
    exportedNotes.push(exportedNote);
  }
  
  const exportData: ExportData = {
    version: '1.0.0',
    exportedAt: new Date().toISOString(),
    noteCount: exportedNotes.length,
    notes: exportedNotes,
  };
  
  // Create and download the file
  const jsonString = JSON.stringify(exportData, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.href = url;
  link.download = `echovault-backup-${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  URL.revokeObjectURL(url);
}

/**
 * Convert base64 string back to Blob
 */
function base64ToBlob(base64: string, type: string): Blob {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return new Blob([bytes], { type });
}

/**
 * Import notes from a JSON file
 * @returns Number of notes imported
 */
export async function importNotes(
  file: File,
  onProgress?: (current: number, total: number) => void
): Promise<{ imported: number; skipped: number; errors: string[] }> {
  const text = await file.text();
  let data: ExportData;
  
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('Invalid JSON file. Please select a valid EchoVault backup file.');
  }
  
  // Validate structure
  if (!data.version || !Array.isArray(data.notes)) {
    throw new Error('Invalid backup file format. Missing required fields.');
  }
  
  const existingNotes = await storage.getAllNotes();
  const existingIds = new Set(existingNotes.map(n => n.id));
  
  let imported = 0;
  let skipped = 0;
  const errors: string[] = [];
  
  for (let i = 0; i < data.notes.length; i++) {
    const exportedNote = data.notes[i];
    onProgress?.(i + 1, data.notes.length);
    
    // Skip if note already exists
    if (existingIds.has(exportedNote.id)) {
      skipped++;
      continue;
    }
    
    try {
      // Reconstruct audio blob if present
      let audioBlob: Blob | null = null;
      if (exportedNote.audioData && exportedNote.audioType) {
        audioBlob = base64ToBlob(exportedNote.audioData, exportedNote.audioType);
      }
      
      const note: Note = {
        id: exportedNote.id,
        title: exportedNote.title,
        transcription: exportedNote.transcription,
        summary: exportedNote.summary,
        tags: exportedNote.tags || [],
        folderId: null,
        category: exportedNote.category,
        difficulty: exportedNote.difficulty as Note['difficulty'],
        studyTime: exportedNote.studyTime,
        keyTopics: exportedNote.keyTopics,
        duration: exportedNote.duration,
        createdAt: exportedNote.createdAt,
        updatedAt: exportedNote.updatedAt,
        waveformData: [], // Will be regenerated if needed
        isStarred: exportedNote.isStarred,
        transcriptionConfidence: exportedNote.transcriptionConfidence as Note['transcriptionConfidence'],
        speakerCount: exportedNote.speakerCount,
        audioBlob,
        audioUrl: audioBlob ? URL.createObjectURL(audioBlob) : null,
      };
      
      await storage.saveNote(note);
      imported++;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      errors.push(`Failed to import "${exportedNote.title}": ${message}`);
    }
  }
  
  return { imported, skipped, errors };
}

/**
 * Get export file size estimate
 */
export async function getExportSizeEstimate(includeAudio: boolean): Promise<string> {
  const notes = await storage.getAllNotes();
  
  let totalSize = 0;
  
  for (const note of notes) {
    // Estimate JSON size (rough)
    totalSize += JSON.stringify({
      id: note.id,
      title: note.title,
      transcription: note.transcription,
      summary: note.summary,
      tags: note.tags,
      category: note.category,
    }).length;
    
    // Add audio size if included
    if (includeAudio && note.audioBlob) {
      // Base64 encoding increases size by ~33%
      totalSize += note.audioBlob.size * 1.33;
    }
  }
  
  // Format size
  if (totalSize < 1024) {
    return `${totalSize} B`;
  } else if (totalSize < 1024 * 1024) {
    return `${(totalSize / 1024).toFixed(1)} KB`;
  } else {
    return `${(totalSize / (1024 * 1024)).toFixed(1)} MB`;
  }
}
