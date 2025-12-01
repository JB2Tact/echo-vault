import Fuse, { IFuseOptions } from 'fuse.js';
import type { Note, SearchResult } from '../types';

const fuseOptions: IFuseOptions<Note> = {
  keys: [
    { name: 'title', weight: 0.4 },
    { name: 'transcription', weight: 0.3 },
    { name: 'summary', weight: 0.2 },
    { name: 'tags', weight: 0.1 },
  ],
  includeMatches: true,
  threshold: 0.4,
  ignoreLocation: true,
  minMatchCharLength: 2,
};

let fuseInstance: Fuse<Note> | null = null;

export function initializeSearch(notes: Note[]): void {
  fuseInstance = new Fuse(notes, fuseOptions);
}

export function searchNotes(query: string): SearchResult[] {
  if (!fuseInstance || !query.trim()) {
    return [];
  }

  const results = fuseInstance.search(query);
  
  return results.map(result => ({
    note: result.item,
    matches: result.matches?.map(match => ({
      key: match.key || '',
      indices: match.indices as [number, number][],
    })) || [],
  }));
}

export function updateSearchIndex(notes: Note[]): void {
  initializeSearch(notes);
}

// =============================
// Advanced search with filters
// =============================

export interface SearchFilters {
  /** Academic category / course name */
  category?: string;
  /** ISO date strings for createdAt range */
  fromDate?: string;
  toDate?: string;
  /** Speaker label such as "A", "B", "professor" */
  speaker?: string;
  /** If true, only return hits that look like homework or assignments */
  homeworkOnly?: boolean;
}

export interface TimestampedHit {
  /** Text snippet around the match */
  snippet: string;
  /** Start time in seconds within the audio */
  time: number;
  /** Optional end time if known */
  endTime?: number;
  /** Which field this came from (transcription, summary, tag, keyMoment, speakerSegment) */
  source: string;
  /** Speaker label if applicable */
  speaker?: string;
}

export interface AdvancedSearchResult extends SearchResult {
  hits: TimestampedHit[];
}

// Heuristic keywords for homework-like instructions
const HOMEWORK_KEYWORDS = [
  'homework',
  'assignment',
  'problem set',
  'pset',
  'exercise',
  'project',
  'due',
  'submit',
  'deadline',
  'quiz',
  'exam',
];

function looksLikeHomework(text: string): boolean {
  const lower = text.toLowerCase();
  return HOMEWORK_KEYWORDS.some((kw) => lower.includes(kw));
}

function snippetAround(text: string, query: string, maxLen = 160): string {
  const lower = text.toLowerCase();
  const idx = lower.indexOf(query.toLowerCase());
  if (idx === -1 || text.length <= maxLen) return text.slice(0, maxLen);

  const start = Math.max(0, idx - Math.floor(maxLen / 2));
  const end = Math.min(text.length, start + maxLen);
  return (start > 0 ? '…' : '') + text.slice(start, end) + (end < text.length ? '…' : '');
}

/**
 * Advanced search that:
 * - Uses Fuse to pick relevant notes
 * - Then scans speaker segments and key moments to produce timestamped hits
 * - Applies optional filters for category, date range, speaker, and homework-only
 */
export function advancedSearchNotes(query: string, filters: SearchFilters = {}): AdvancedSearchResult[] {
  if (!fuseInstance || !query.trim()) {
    return [];
  }

  const normalizedQuery = query.trim().toLowerCase();

  // Start from basic Fuse results to rank notes
  const baseResults = searchNotes(query);

  const fromTime = filters.fromDate ? new Date(filters.fromDate).getTime() : undefined;
  const toTime = filters.toDate ? new Date(filters.toDate).getTime() : undefined;
  const speakerFilter = filters.speaker?.toLowerCase();

  const resultsWithHits: AdvancedSearchResult[] = [];

  for (const base of baseResults) {
    const note = base.note;

    // Category / "course" filter
    if (filters.category && note.category !== filters.category) {
      continue;
    }

    // Date range filter based on createdAt
    const createdAtTime = new Date(note.createdAt).getTime();
    if (fromTime && createdAtTime < fromTime) continue;
    if (toTime && createdAtTime > toTime) continue;

    const hits: TimestampedHit[] = [];

    // 1) Speaker segments (best for timestamped queries)
    if (note.speakers && note.speakers.length > 0) {
      for (const seg of note.speakers) {
        if (!seg.text) continue;

        if (speakerFilter && !seg.speaker.toLowerCase().includes(speakerFilter)) {
          continue;
        }

        const textLower = seg.text.toLowerCase();
        if (!textLower.includes(normalizedQuery)) continue;

        const snippet = snippetAround(seg.text, query);
        if (filters.homeworkOnly && !looksLikeHomework(snippet)) continue;

        const midTime = seg.start + (seg.end - seg.start) / 2;
        hits.push({
          snippet,
          time: midTime,
          endTime: seg.end,
          source: 'speakerSegment',
          speaker: seg.speaker,
        });
      }
    }

    // 2) Key moments (already have timestamps)
    if (note.keyMoments && note.keyMoments.length > 0) {
      for (const km of note.keyMoments) {
        const textLower = km.text.toLowerCase();
        if (!textLower.includes(normalizedQuery)) continue;

        const snippet = snippetAround(km.text, query);
        if (filters.homeworkOnly && !looksLikeHomework(snippet)) continue;

        const firstTs = km.timestamps[0];
        hits.push({
          snippet,
          time: firstTs?.start ?? 0,
          endTime: firstTs?.end,
          source: 'keyMoment',
        });
      }
    }

    // 3) Fallback: plain transcription / summary when we don't have detailed timing
    if (hits.length === 0) {
      if (note.transcription) {
        const lower = note.transcription.toLowerCase();
        if (lower.includes(normalizedQuery)) {
          const snippet = snippetAround(note.transcription, query);
          if (!filters.homeworkOnly || looksLikeHomework(snippet)) {
            // Approximate time by proportion of text position
            const idx = lower.indexOf(normalizedQuery);
            const ratio = note.transcription.length > 0 ? idx / note.transcription.length : 0;
            const approxTime = note.duration * ratio;
            hits.push({
              snippet,
              time: approxTime,
              source: 'transcription',
            });
          }
        }
      }

      if (hits.length === 0 && note.summary) {
        const lower = note.summary.toLowerCase();
        if (lower.includes(normalizedQuery)) {
          const snippet = snippetAround(note.summary, query);
          if (!filters.homeworkOnly || looksLikeHomework(snippet)) {
            hits.push({
              snippet,
              time: 0,
              source: 'summary',
            });
          }
        }
      }
    }

    if (hits.length > 0) {
      resultsWithHits.push({
        ...base,
        hits,
      });
    }
  }

  return resultsWithHits;
}

// Highlight matching text
export function highlightMatches(
  text: string,
  indices: [number, number][]
): { text: string; isHighlighted: boolean }[] {
  if (!indices || indices.length === 0) {
    return [{ text, isHighlighted: false }];
  }

  const result: { text: string; isHighlighted: boolean }[] = [];
  let lastIndex = 0;

  // Sort indices by start position
  const sortedIndices = [...indices].sort((a, b) => a[0] - b[0]);

  sortedIndices.forEach(([start, end]) => {
    // Add non-highlighted text before this match
    if (start > lastIndex) {
      result.push({
        text: text.slice(lastIndex, start),
        isHighlighted: false,
      });
    }

    // Add highlighted match
    result.push({
      text: text.slice(start, end + 1),
      isHighlighted: true,
    });

    lastIndex = end + 1;
  });

  // Add remaining text
  if (lastIndex < text.length) {
    result.push({
      text: text.slice(lastIndex),
      isHighlighted: false,
    });
  }

  return result;
}
