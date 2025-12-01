// Summarization with Gemini AI and extractive fallback
import { isGeminiAvailable, summarizeWithGemini } from './gemini';

// Enhanced extractive summarization (fallback) with bullet points
export function generateSummary(transcription: string): string {
  if (!transcription || transcription.trim().length === 0) {
    return 'No transcription available to summarize.';
  }

  // Split into sentences
  const sentences = transcription
    .split(/[.!?]+/)
    .map(s => s.trim())
    .filter(s => s.length > 10);

  if (sentences.length === 0) {
    // If no proper sentences, return as a single bullet point
    const words = transcription.split(' ').slice(0, 30).join(' ');
    return `• ${words}${transcription.length > words.length ? '...' : ''}`;
  }

  if (sentences.length <= 2) {
    // Convert short content to bullet points
    const bulletPoints = sentences.map(sentence => {
      let cleanSentence = sentence.trim();
      if (!cleanSentence.endsWith('.') && !cleanSentence.endsWith('!') && !cleanSentence.endsWith('?')) {
        cleanSentence += '.';
      }
      return `• ${cleanSentence}`;
    });
    return bulletPoints.join('\n');
  }

  // Calculate term frequency for each word
  const wordFreq = new Map<string, number>();
  const stopWords = new Set([
    'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
    'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
    'should', 'may', 'might', 'must', 'shall', 'can', 'need', 'dare',
    'ought', 'used', 'to', 'of', 'in', 'for', 'on', 'with', 'at', 'by',
    'from', 'as', 'into', 'through', 'during', 'before', 'after', 'above',
    'below', 'between', 'under', 'again', 'further', 'then', 'once', 'here',
    'there', 'when', 'where', 'why', 'how', 'all', 'each', 'few', 'more',
    'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only', 'own',
    'same', 'so', 'than', 'too', 'very', 'just', 'and', 'but', 'if', 'or',
    'because', 'until', 'while', 'although', 'though', 'this', 'that',
    'these', 'those', 'i', 'me', 'my', 'myself', 'we', 'our', 'ours',
    'you', 'your', 'yours', 'he', 'him', 'his', 'she', 'her', 'hers',
    'it', 'its', 'they', 'them', 'their', 'what', 'which', 'who', 'whom',
  ]);

  // Count word frequencies
  sentences.forEach(sentence => {
    const words = sentence.toLowerCase().split(/\s+/);
    words.forEach(word => {
      const cleaned = word.replace(/[^a-z]/g, '');
      if (cleaned.length > 2 && !stopWords.has(cleaned)) {
        wordFreq.set(cleaned, (wordFreq.get(cleaned) || 0) + 1);
      }
    });
  });

  // Score each sentence
  const scoredSentences = sentences.map((sentence, index) => {
    const words = sentence.toLowerCase().split(/\s+/);
    let score = 0;

    // Term frequency score
    words.forEach(word => {
      const cleaned = word.replace(/[^a-z]/g, '');
      score += wordFreq.get(cleaned) || 0;
    });

    // Normalize by sentence length
    score = score / Math.max(words.length, 1);

    // Position bonus (first and last sentences are often important)
    if (index === 0) score *= 1.5;
    if (index === sentences.length - 1) score *= 1.2;

    // Length bonus (prefer medium-length sentences)
    const idealLength = 15;
    const lengthPenalty = Math.abs(words.length - idealLength) / idealLength;
    score *= (1 - lengthPenalty * 0.3);

    return { sentence, score, index };
  });

  // Sort by score and pick top sentences
  scoredSentences.sort((a, b) => b.score - a.score);
  
  // Take top 2-3 sentences
  const numSentences = Math.min(3, Math.ceil(sentences.length / 3));
  const topSentences = scoredSentences
    .slice(0, numSentences)
    .sort((a, b) => a.index - b.index); // Restore original order

  // Build beautiful bullet-point summary
  const bulletPoints = topSentences.map(s => {
    let sentence = s.sentence.trim();
    // Ensure proper punctuation
    if (!sentence.endsWith('.') && !sentence.endsWith('!') && !sentence.endsWith('?')) {
      sentence += '.';
    }
    return `• ${sentence}`;
  });

  return bulletPoints.join('\n');
}

// Regenerate summary - uses Gemini if available, otherwise extractive
export async function regenerateSummary(transcription: string): Promise<string> {
  console.log('=== regenerateSummary START ===');
  
  const text = transcription?.trim() || '';
  
  if (!text) {
    throw new Error('No transcription to summarize.');
  }

  // Check Gemini availability
  const geminiOk = isGeminiAvailable();
  console.log('Gemini available:', geminiOk);
  
  if (geminiOk) {
    // Try Gemini
    console.log('Calling Gemini API...');
    try {
      const result = await summarizeWithGemini(text);
      console.log('Gemini returned:', result?.substring(0, 50));
      return result;
    } catch (error) {
      console.error('Gemini API failed:', error);
      // Re-throw to show the error to user
      throw error;
    }
  }
  
  // Fallback to extractive
  console.log('Using extractive fallback (Gemini not available - check API key in Settings)');
  return generateExtractedSummary(text);
}

/**
 * Generate an extracted summary using sentence scoring
 */
function generateExtractedSummary(transcription: string): string {
  console.log('Generating extractive summary...');
  
  const sentences = transcription
    .split(/[.!?]+/)
    .map(s => s.trim())
    .filter(s => s.length > 10);

  console.log('Sentences found:', sentences.length);

  if (sentences.length === 0) {
    const words = transcription.split(/\s+/).slice(0, 30).join(' ');
    return words + (transcription.length > words.length ? '...' : '');
  }

  if (sentences.length <= 2) {
    return sentences.join('. ') + '.';
  }

  // Score sentences by importance
  const scoredSentences = sentences.map((sentence, index) => {
    let score = 0;
    
    // Position bonus
    if (index === 0) score += 3;
    if (index === sentences.length - 1) score += 2;
    
    // Length bonus (prefer medium length)
    const words = sentence.split(/\s+/).length;
    if (words >= 8 && words <= 25) score += 2;
    
    // Keyword bonus
    const keywords = ['important', 'key', 'main', 'should', 'must', 'need', 'goal', 'result'];
    const lowerSentence = sentence.toLowerCase();
    keywords.forEach(kw => {
      if (lowerSentence.includes(kw)) score += 1;
    });
    
    return { sentence, score, index };
  });

  // Sort by score, take top 3, then restore order
  const topSentences = scoredSentences
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .sort((a, b) => a.index - b.index);

  // Format as bullet points
  const bullets = topSentences.map(s => `• ${s.sentence}`);
  const summary = bullets.join('\n');

  console.log('Extractive summary generated, length:', summary.length);
  return summary;
}

// Smart summary - tries Gemini first, falls back to extractive
export async function generateSmartSummary(transcription: string): Promise<string> {
  if (!transcription || transcription.trim().length === 0) {
    return 'No transcription available to summarize.';
  }

  // Try Gemini for intelligent summary
  if (isGeminiAvailable()) {
    try {
      return await summarizeWithGemini(transcription);
    } catch (error) {
      console.warn('Gemini summarization failed, using extractive fallback:', error);
    }
  }

  // Fallback to extractive
  return generateSummary(transcription);
}
