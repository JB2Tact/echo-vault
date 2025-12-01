/**
 * Advanced Study Features
 * - AI Tag Suggestions with TF-IDF algorithm
 * - Spaced Repetition (SM-2 Algorithm)
 * - Study Sessions
 * - Knowledge Graph
 * - Note Comparison
 */

import { getGeminiApiKey, isGeminiAvailable } from './gemini';
import type { Note, StudySession, ReviewSchedule, Bookmark } from '../types';

// ============================================
// AI TAG SUGGESTIONS (TF-IDF + Gemini)
// ============================================

// Common academic tag categories
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const _TAG_CATEGORIES = {
  content: ['definition', 'example', 'formula', 'theorem', 'concept', 'principle'],
  importance: ['exam', 'midterm', 'final', 'quiz', 'important', 'key-point'],
  type: ['lecture', 'discussion', 'review', 'tutorial', 'lab', 'seminar'],
  action: ['todo', 'review-later', 'practice', 'memorize', 'understand'],
};

/**
 * TF-IDF based keyword extraction for tag suggestions
 */
function extractKeywordsWithTFIDF(text: string, topN: number = 8): string[] {
  const words = text.toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 3);

  // Stop words to filter out
  const stopWords = new Set([
    'this', 'that', 'these', 'those', 'about', 'above', 'after', 'again',
    'against', 'also', 'been', 'before', 'being', 'below', 'between',
    'both', 'cannot', 'could', 'does', 'doing', 'down', 'during', 'each',
    'even', 'every', 'from', 'further', 'have', 'having', 'here', 'into',
    'just', 'more', 'most', 'only', 'other', 'ought', 'over', 'same',
    'should', 'some', 'such', 'than', 'then', 'there', 'therefore',
    'through', 'under', 'until', 'very', 'what', 'when', 'where', 'which',
    'while', 'will', 'with', 'would', 'your', 'their', 'they', 'them',
    'were', 'going', 'want', 'know', 'think', 'make', 'like', 'really',
    'actually', 'basically', 'probably', 'something', 'anything', 'everything',
  ]);

  // Calculate term frequency
  const termFreq = new Map<string, number>();
  const filteredWords = words.filter(w => !stopWords.has(w));
  
  filteredWords.forEach(word => {
    termFreq.set(word, (termFreq.get(word) || 0) + 1);
  });

  // Calculate TF-IDF scores (simplified - using log normalization)
  const totalWords = filteredWords.length;
  const tfidfScores: Array<{ term: string; score: number }> = [];

  termFreq.forEach((freq, term) => {
    // TF: log-normalized frequency
    const tf = 1 + Math.log(freq);
    // IDF approximation: penalize very common terms
    const idf = Math.log(totalWords / (freq + 1)) + 1;
    const score = tf * idf;
    
    tfidfScores.push({ term, score });
  });

  // Sort by score and return top N
  return tfidfScores
    .sort((a, b) => b.score - a.score)
    .slice(0, topN)
    .map(item => item.term);
}

/**
 * AI-powered tag suggestion using Gemini
 */
export async function suggestTagsWithAI(transcription: string, title: string): Promise<string[]> {
  // First, get TF-IDF based keywords as fallback
  const tfidfTags = extractKeywordsWithTFIDF(transcription, 5);
  
  if (!isGeminiAvailable()) {
    return tfidfTags;
  }

  const apiKey = getGeminiApiKey();
  if (!apiKey) return tfidfTags;

  const prompt = `Analyze this academic note and suggest 5-8 relevant tags for organization.

Title: "${title}"
Content: "${transcription.substring(0, 1500)}"

Consider tags from these categories:
- Content type: definition, example, formula, theorem, concept
- Importance: exam, midterm, important, key-point
- Note type: lecture, review, tutorial
- Action needed: review-later, practice, memorize

Return ONLY a JSON array of lowercase tag strings, e.g.: ["calculus", "derivatives", "exam", "formula"]`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.3, maxOutputTokens: 256 }
        })
      }
    );

    if (!response.ok) return tfidfTags;

    const data = await response.json();
    const content = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    
    // Extract JSON array from response
    const match = content.match(/\[[\s\S]*?\]/);
    if (match) {
      const tags = JSON.parse(match[0]) as string[];
      // Combine AI tags with TF-IDF tags, remove duplicates
      const combined = [...new Set([...tags, ...tfidfTags])];
      return combined.slice(0, 10);
    }
    
    return tfidfTags;
  } catch (error) {
    console.warn('AI tag suggestion failed:', error);
    return tfidfTags;
  }
}

// ============================================
// SPACED REPETITION (SM-2 Algorithm)
// ============================================

const STORAGE_KEY_REVIEWS = 'echovault_review_schedules';

/**
 * SM-2 Spaced Repetition Algorithm
 * Based on SuperMemo 2 algorithm by Piotr Wozniak
 */
export function calculateNextReview(
  quality: number, // 0-5 rating (0-2 = fail, 3-5 = pass)
  currentSchedule?: ReviewSchedule
): ReviewSchedule {
  let repetitions = currentSchedule?.repetitions || 0;
  let easeFactor = currentSchedule?.easeFactor || 2.5;
  let interval = currentSchedule?.interval || 1;

  // SM-2 Algorithm
  if (quality < 3) {
    // Failed - reset
    repetitions = 0;
    interval = 1;
  } else {
    // Passed - calculate new interval
    if (repetitions === 0) {
      interval = 1;
    } else if (repetitions === 1) {
      interval = 6;
    } else {
      interval = Math.round(interval * easeFactor);
    }
    repetitions++;
  }

  // Update ease factor (minimum 1.3)
  easeFactor = Math.max(1.3, easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));

  const now = new Date();
  const nextReview = new Date(now.getTime() + interval * 24 * 60 * 60 * 1000);

  return {
    noteId: currentSchedule?.noteId || '',
    nextReviewAt: nextReview.toISOString(),
    interval,
    easeFactor,
    repetitions,
    lastReviewedAt: now.toISOString(),
  };
}

/**
 * Get all review schedules from storage
 */
export function getReviewSchedules(): ReviewSchedule[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY_REVIEWS);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

/**
 * Save review schedule
 */
export function saveReviewSchedule(schedule: ReviewSchedule): void {
  const schedules = getReviewSchedules();
  const index = schedules.findIndex(s => s.noteId === schedule.noteId);
  
  if (index >= 0) {
    schedules[index] = schedule;
  } else {
    schedules.push(schedule);
  }
  
  localStorage.setItem(STORAGE_KEY_REVIEWS, JSON.stringify(schedules));
}

/**
 * Get notes due for review
 */
export function getNotesDueForReview(notes: Note[]): Note[] {
  const schedules = getReviewSchedules();
  const now = new Date();
  
  const dueNoteIds = new Set(
    schedules
      .filter(s => new Date(s.nextReviewAt) <= now)
      .map(s => s.noteId)
  );

  // Also include notes never reviewed
  const reviewedIds = new Set(schedules.map(s => s.noteId));
  
  return notes.filter(note => 
    dueNoteIds.has(note.id) || !reviewedIds.has(note.id)
  );
}

/**
 * Get review statistics for a note
 */
export function getReviewStats(noteId: string): ReviewSchedule | null {
  const schedules = getReviewSchedules();
  return schedules.find(s => s.noteId === noteId) || null;
}

// ============================================
// STUDY SESSIONS (Playlist Mode)
// ============================================

const STORAGE_KEY_SESSIONS = 'echovault_study_sessions';

/**
 * Create a new study session
 */
export function createStudySession(
  name: string,
  notes: Note[],
  category?: string
): StudySession {
  const session: StudySession = {
    id: `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    name,
    noteIds: notes.map(n => n.id),
    category,
    currentIndex: 0,
    createdAt: new Date().toISOString(),
  };

  const sessions = getStudySessions();
  sessions.push(session);
  localStorage.setItem(STORAGE_KEY_SESSIONS, JSON.stringify(sessions));

  return session;
}

/**
 * Get all study sessions
 */
export function getStudySessions(): StudySession[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY_SESSIONS);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

/**
 * Update study session progress
 */
export function updateStudySession(sessionId: string, updates: Partial<StudySession>): void {
  const sessions = getStudySessions();
  const index = sessions.findIndex(s => s.id === sessionId);
  
  if (index >= 0) {
    sessions[index] = { ...sessions[index], ...updates };
    localStorage.setItem(STORAGE_KEY_SESSIONS, JSON.stringify(sessions));
  }
}

/**
 * Delete a study session
 */
export function deleteStudySession(sessionId: string): void {
  const sessions = getStudySessions().filter(s => s.id !== sessionId);
  localStorage.setItem(STORAGE_KEY_SESSIONS, JSON.stringify(sessions));
}

// ============================================
// KNOWLEDGE GRAPH (Topic Extraction & Linking)
// ============================================

export interface TopicNode {
  id: string;
  label: string;
  noteIds: string[];
  weight: number; // How many times this topic appears
  category?: string;
}

export interface TopicEdge {
  source: string;
  target: string;
  weight: number; // Co-occurrence strength
}

export interface KnowledgeGraph {
  nodes: TopicNode[];
  edges: TopicEdge[];
}

/**
 * Build a knowledge graph from notes using topic co-occurrence
 */
export function buildKnowledgeGraph(notes: Note[]): KnowledgeGraph {
  const topicToNotes = new Map<string, Set<string>>();
  const topicCategories = new Map<string, string>();

  // Extract topics from each note
  notes.forEach(note => {
    const topics = [
      ...(note.keyTopics || []),
      ...(note.tags || []),
      ...(note.aiSuggestedTags || []),
    ].map(t => t.toLowerCase().trim());

    topics.forEach(topic => {
      if (!topicToNotes.has(topic)) {
        topicToNotes.set(topic, new Set());
      }
      topicToNotes.get(topic)!.add(note.id);
      
      if (note.category && !topicCategories.has(topic)) {
        topicCategories.set(topic, note.category);
      }
    });
  });

  // Build nodes
  const nodes: TopicNode[] = [];
  topicToNotes.forEach((noteIds, topic) => {
    nodes.push({
      id: topic,
      label: topic.charAt(0).toUpperCase() + topic.slice(1),
      noteIds: Array.from(noteIds),
      weight: noteIds.size,
      category: topicCategories.get(topic),
    });
  });

  // Build edges (co-occurrence in same note)
  const edges: TopicEdge[] = [];
  const edgeMap = new Map<string, number>();

  notes.forEach(note => {
    const topics = [
      ...(note.keyTopics || []),
      ...(note.tags || []),
    ].map(t => t.toLowerCase().trim());

    // Create edges between all pairs of topics in the same note
    for (let i = 0; i < topics.length; i++) {
      for (let j = i + 1; j < topics.length; j++) {
        const [a, b] = [topics[i], topics[j]].sort();
        const key = `${a}::${b}`;
        edgeMap.set(key, (edgeMap.get(key) || 0) + 1);
      }
    }
  });

  edgeMap.forEach((weight, key) => {
    const [source, target] = key.split('::');
    edges.push({ source, target, weight });
  });

  // Sort nodes by weight for better visualization
  nodes.sort((a, b) => b.weight - a.weight);

  return { nodes: nodes.slice(0, 50), edges }; // Limit to top 50 nodes
}

/**
 * Find related topics using graph traversal (BFS)
 */
export function findRelatedTopics(graph: KnowledgeGraph, topicId: string, depth: number = 2): string[] {
  const visited = new Set<string>([topicId]);
  const queue: Array<{ id: string; level: number }> = [{ id: topicId, level: 0 }];
  const related: string[] = [];

  while (queue.length > 0) {
    const { id, level } = queue.shift()!;
    
    if (level >= depth) continue;

    // Find connected topics
    graph.edges
      .filter(e => e.source === id || e.target === id)
      .forEach(edge => {
        const connected = edge.source === id ? edge.target : edge.source;
        if (!visited.has(connected)) {
          visited.add(connected);
          related.push(connected);
          queue.push({ id: connected, level: level + 1 });
        }
      });
  }

  return related;
}

// ============================================
// NOTE COMPARISON
// ============================================

export interface ComparisonResult {
  commonTopics: string[];
  uniqueToFirst: string[];
  uniqueToSecond: string[];
  similarity: number; // Jaccard similarity 0-1
  aiAnalysis?: string;
}

/**
 * Compare two notes using Jaccard similarity and topic extraction
 */
export function compareNotes(note1: Note, note2: Note): ComparisonResult {
  const getTopics = (note: Note): Set<string> => {
    const topics = [
      ...(note.keyTopics || []),
      ...(note.tags || []),
      ...(note.aiSuggestedTags || []),
    ].map(t => t.toLowerCase().trim());
    return new Set(topics);
  };

  const topics1 = getTopics(note1);
  const topics2 = getTopics(note2);

  // Calculate intersection and differences
  const common = new Set([...topics1].filter(t => topics2.has(t)));
  const unique1 = new Set([...topics1].filter(t => !topics2.has(t)));
  const unique2 = new Set([...topics2].filter(t => !topics1.has(t)));

  // Jaccard similarity
  const union = new Set([...topics1, ...topics2]);
  const similarity = union.size > 0 ? common.size / union.size : 0;

  return {
    commonTopics: Array.from(common),
    uniqueToFirst: Array.from(unique1),
    uniqueToSecond: Array.from(unique2),
    similarity,
  };
}

/**
 * AI-powered note comparison
 */
export async function compareNotesWithAI(note1: Note, note2: Note): Promise<string> {
  if (!isGeminiAvailable()) {
    const comparison = compareNotes(note1, note2);
    return `**Similarity:** ${Math.round(comparison.similarity * 100)}%\n\n**Common Topics:** ${comparison.commonTopics.join(', ') || 'None'}\n\n**Unique to first note:** ${comparison.uniqueToFirst.join(', ') || 'None'}\n\n**Unique to second note:** ${comparison.uniqueToSecond.join(', ') || 'None'}`;
  }

  const apiKey = getGeminiApiKey();
  if (!apiKey) throw new Error('Gemini API key not found');

  const prompt = `Compare these two academic notes and analyze their relationship:

NOTE 1: "${note1.title}"
${note1.transcription.substring(0, 1000)}

NOTE 2: "${note2.title}"
${note2.transcription.substring(0, 1000)}

Provide a detailed comparison:
1. What topics do they share?
2. What unique information does each contain?
3. How do they complement each other for studying?
4. What's different in perspective or depth?
5. Recommendations for how to use both together.

Format with clear sections using **bold** headers.`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.5, maxOutputTokens: 1024 }
      })
    }
  );

  if (!response.ok) throw new Error('Failed to compare notes with AI');

  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || 'Unable to generate comparison';
}

// ============================================
// BOOKMARK UTILITIES
// ============================================

/**
 * Create a bookmark
 */
export function createBookmark(
  timestamp: number,
  label: string,
  type: Bookmark['type'],
  text?: string
): Bookmark {
  return {
    id: `bm_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    timestamp,
    label,
    type,
    text,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Get bookmark color based on type
 */
export function getBookmarkColor(type: Bookmark['type']): string {
  const colors = {
    'important': 'from-red-500 to-orange-500',
    'exam-tip': 'from-yellow-500 to-amber-500',
    'question': 'from-blue-500 to-cyan-500',
    'definition': 'from-purple-500 to-pink-500',
    'example': 'from-green-500 to-emerald-500',
  };
  return colors[type] || 'from-gray-500 to-slate-500';
}

/**
 * Get bookmark icon based on type
 */
export function getBookmarkIcon(type: Bookmark['type']): string {
  const icons = {
    'important': '⭐',
    'exam-tip': '📝',
    'question': '❓',
    'definition': '📖',
    'example': '💡',
  };
  return icons[type] || '🔖';
}

// ============================================
// EXAM CHEAT SHEET GENERATOR
// ============================================

/**
 * Generate an exam cheat sheet from multiple notes
 */
export async function generateCheatSheet(notes: Note[], subject?: string): Promise<string> {
  if (!isGeminiAvailable()) {
    throw new Error('Gemini API is required for cheat sheet generation');
  }

  const apiKey = getGeminiApiKey();
  if (!apiKey) throw new Error('Gemini API key not found');

  // Combine all note content
  const combinedContent = notes
    .map(n => `## ${n.title}\n${n.transcription}`)
    .join('\n\n')
    .substring(0, 8000); // Limit for API

  const prompt = `Create a comprehensive one-page EXAM CHEAT SHEET from these lecture notes${subject ? ` for ${subject}` : ''}.

NOTES CONTENT:
${combinedContent}

Create a dense, well-organized cheat sheet with:

1. **KEY FORMULAS** - All important formulas with brief explanations
2. **CORE CONCEPTS** - Main ideas in 1-2 sentences each
3. **DEFINITIONS** - Critical terms with concise definitions
4. **COMMON MISTAKES** - Things to watch out for
5. **QUICK TIPS** - Exam strategies and shortcuts
6. **EDGE CASES** - Special conditions or exceptions

Format for maximum density:
- Use abbreviations where clear
- Use bullet points and sub-bullets
- Group related items together
- Include memory tricks if helpful

Make it scannable and exam-ready!`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.4, maxOutputTokens: 2048 }
      })
    }
  );

  if (!response.ok) throw new Error('Failed to generate cheat sheet');

  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || 'Unable to generate cheat sheet';
}

// ============================================
// PRACTICE QUESTIONS GENERATOR
// ============================================

/**
 * Generate practice questions from a note
 */
export async function generatePracticeQuestions(
  note: Note,
  difficulty: 'easy' | 'medium' | 'hard' = 'medium',
  count: number = 5
): Promise<string> {
  if (!isGeminiAvailable()) {
    throw new Error('Gemini API is required for practice questions');
  }

  const apiKey = getGeminiApiKey();
  if (!apiKey) throw new Error('Gemini API key not found');

  const difficultyGuide = {
    easy: 'basic recall and understanding questions',
    medium: 'application and analysis questions',
    hard: 'synthesis, evaluation, and complex problem-solving questions',
  };

  const prompt = `Generate ${count} practice questions from this academic content.

CONTENT:
"${note.transcription.substring(0, 3000)}"

DIFFICULTY: ${difficulty.toUpperCase()} - Focus on ${difficultyGuide[difficulty]}

Create questions in this format:

**Question 1:** [Question text]
*Difficulty: ${difficulty}*
*Topic: [relevant topic]*

<details>
<summary>Show Answer</summary>

[Detailed answer with explanation]

</details>

---

Requirements:
- Questions should progressively build in complexity
- Include a mix of question types (multiple choice, short answer, problem-solving)
- Provide thorough explanations in answers
- Reference specific concepts from the content
- Add tips or common mistakes where relevant`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.7, maxOutputTokens: 2048 }
      })
    }
  );

  if (!response.ok) throw new Error('Failed to generate practice questions');

  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || 'Unable to generate questions';
}
