/**
 * Migration helper to categorize existing notes
 */

import { detectTopic } from './topicDetection';
import type { Note } from '../types';

/**
 * Categorize existing notes that don't have categories
 */
export async function categorizeExistingNotes(notes: Note[]): Promise<Note[]> {
  console.log('🔄 Starting categorization of existing notes...');
  
  const updatedNotes: Note[] = [];
  
  for (const note of notes) {
    // Skip if already categorized
    if (note.category) {
      updatedNotes.push(note);
      continue;
    }
    
    console.log(`📝 Categorizing note: "${note.title}"`);
    
    try {
      // Detect topic for this note
      const topicAnalysis = await detectTopic(note.transcription, note.title);
      
      const updatedNote: Note = {
        ...note,
        category: topicAnalysis.primaryCategory,
        difficulty: topicAnalysis.difficulty,
        studyTime: topicAnalysis.studyTime,
        keyTopics: topicAnalysis.keyTopics,
      };
      
      updatedNotes.push(updatedNote);
      console.log(`✅ Categorized as: ${topicAnalysis.primaryCategory}`);
      
      // Small delay to avoid overwhelming the API
      await new Promise(resolve => setTimeout(resolve, 100));
      
    } catch (error) {
      console.warn(`⚠️ Failed to categorize note "${note.title}":`, error);
      
      // Add fallback category
      const updatedNote: Note = {
        ...note,
        category: 'General Studies',
        difficulty: 'intermediate',
        studyTime: Math.max(Math.ceil(note.transcription.length / 100) * 5, 10),
        keyTopics: [],
      };
      
      updatedNotes.push(updatedNote);
    }
  }
  
  console.log('✅ Categorization complete!');
  return updatedNotes;
}

/**
 * Check if notes need categorization
 */
export function needsCategorization(notes: Note[]): boolean {
  return notes.some(note => !note.category);
}
