/**
 * AI-Powered Topic Detection and Categorization
 * Netflix-style automatic categorization for student notes
 */

import { getGeminiApiKey, isGeminiAvailable } from './gemini';

// Academic categories (Netflix-style)
export const ACADEMIC_CATEGORIES = {
  'Mathematics': {
    icon: '📐',
    color: 'from-blue-500 to-cyan-500',
    keywords: ['math', 'calculus', 'algebra', 'geometry', 'statistics', 'probability', 'theorem', 'equation', 'derivative', 'integral']
  },
  'Computer Science': {
    icon: '💻',
    color: 'from-purple-500 to-pink-500',
    keywords: ['programming', 'algorithm', 'data structure', 'software', 'coding', 'python', 'javascript', 'database', 'AI', 'machine learning']
  },
  'Social Sciences': {
    icon: '🏛️',
    color: 'from-green-500 to-emerald-500',
    keywords: ['psychology', 'sociology', 'anthropology', 'political science', 'economics', 'history', 'philosophy', 'culture', 'society']
  },
  'Natural Sciences': {
    icon: '🔬',
    color: 'from-orange-500 to-red-500',
    keywords: ['biology', 'chemistry', 'physics', 'science', 'experiment', 'hypothesis', 'molecule', 'atom', 'cell', 'evolution']
  },
  'Business & Economics': {
    icon: '📊',
    color: 'from-yellow-500 to-orange-500',
    keywords: ['business', 'economics', 'finance', 'marketing', 'management', 'accounting', 'investment', 'market', 'profit', 'strategy']
  },
  'Literature & Languages': {
    icon: '📚',
    color: 'from-indigo-500 to-purple-500',
    keywords: ['literature', 'english', 'writing', 'language', 'poetry', 'novel', 'grammar', 'linguistics', 'rhetoric', 'composition']
  },
  'Engineering': {
    icon: '⚙️',
    color: 'from-gray-500 to-slate-500',
    keywords: ['engineering', 'mechanical', 'electrical', 'civil', 'design', 'construction', 'technology', 'system', 'process', 'optimization']
  },
  'Medicine & Health': {
    icon: '🏥',
    color: 'from-red-500 to-pink-500',
    keywords: ['medicine', 'health', 'anatomy', 'physiology', 'disease', 'treatment', 'diagnosis', 'patient', 'medical', 'healthcare']
  },
  'Arts & Design': {
    icon: '🎨',
    color: 'from-pink-500 to-rose-500',
    keywords: ['art', 'design', 'creative', 'visual', 'aesthetic', 'drawing', 'painting', 'sculpture', 'graphic', 'multimedia']
  },
  'General Studies': {
    icon: '📝',
    color: 'from-slate-500 to-gray-500',
    keywords: ['general', 'study', 'note', 'lecture', 'class', 'course', 'education', 'learning', 'academic', 'school']
  }
} as const;

export type CategoryName = keyof typeof ACADEMIC_CATEGORIES;

interface TopicAnalysis {
  primaryCategory: CategoryName;
  secondaryCategories: CategoryName[];
  confidence: number;
  keyTopics: string[];
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  studyTime: number; // estimated minutes
}

/**
 * Detect topic using AI (Gemini) with keyword fallback
 */
export async function detectTopic(transcription: string, title?: string): Promise<TopicAnalysis> {
  const text = `${title || ''} ${transcription}`.toLowerCase();
  
  // Try AI detection first
  if (isGeminiAvailable()) {
    try {
      const aiAnalysis = await detectTopicWithAI(text);
      if (aiAnalysis) return aiAnalysis;
    } catch (error) {
      console.warn('AI topic detection failed, falling back to keyword matching:', error);
    }
  }
  
  // Fallback to keyword-based detection
  return detectTopicWithKeywords(text);
}

/**
 * AI-powered topic detection using Gemini
 */
async function detectTopicWithAI(text: string): Promise<TopicAnalysis | null> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) return null;

  const prompt = `Analyze this academic content and categorize it:

Content: "${text.substring(0, 1000)}"

Categories available: ${Object.keys(ACADEMIC_CATEGORIES).join(', ')}

Respond with JSON only:
{
  "primaryCategory": "most relevant category",
  "secondaryCategories": ["up to 2 other relevant categories"],
  "confidence": 0.95,
  "keyTopics": ["3-5 main topics/concepts mentioned"],
  "difficulty": "beginner|intermediate|advanced",
  "studyTime": 30
}`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [{ text: prompt }]
          }]
        })
      }
    );

    if (!response.ok) throw new Error(`Gemini API error: ${response.status}`);
    
    const data = await response.json();
    const content = data.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!content) throw new Error('No content in Gemini response');
    
    // Extract JSON from response
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON found in response');
    
    const analysis = JSON.parse(jsonMatch[0]);
    
    // Validate the response
    if (!ACADEMIC_CATEGORIES[analysis.primaryCategory as CategoryName]) {
      throw new Error('Invalid primary category');
    }
    
    return {
      primaryCategory: analysis.primaryCategory,
      secondaryCategories: analysis.secondaryCategories?.filter(
        (cat: string) => ACADEMIC_CATEGORIES[cat as CategoryName]
      ) || [],
      confidence: Math.min(Math.max(analysis.confidence || 0.5, 0), 1),
      keyTopics: analysis.keyTopics || [],
      difficulty: ['beginner', 'intermediate', 'advanced'].includes(analysis.difficulty) 
        ? analysis.difficulty 
        : 'intermediate',
      studyTime: Math.max(analysis.studyTime || 15, 5)
    };
    
  } catch (error) {
    console.error('AI topic detection error:', error);
    return null;
  }
}

/**
 * Keyword-based topic detection (fallback)
 */
function detectTopicWithKeywords(text: string): TopicAnalysis {
  const categoryScores: Record<CategoryName, number> = {} as any;
  
  // Calculate scores for each category
  Object.entries(ACADEMIC_CATEGORIES).forEach(([category, config]) => {
    const score = config.keywords.reduce((total, keyword) => {
      const regex = new RegExp(`\\b${keyword}\\b`, 'gi');
      const matches = text.match(regex);
      return total + (matches ? matches.length : 0);
    }, 0);
    categoryScores[category as CategoryName] = score;
  });
  
  // Find primary and secondary categories
  const sortedCategories = Object.entries(categoryScores)
    .sort(([,a], [,b]) => b - a)
    .map(([category]) => category as CategoryName);
  
  const primaryCategory = sortedCategories[0] || 'General Studies';
  const secondaryCategories = sortedCategories
    .slice(1, 3)
    .filter(cat => categoryScores[cat] > 0);
  
  // Extract key topics (simple approach)
  const keyTopics = extractKeyTopics(text);
  
  // Estimate difficulty and study time
  const difficulty = estimateDifficulty(text);
  const studyTime = Math.max(Math.ceil(text.length / 100) * 5, 10);
  
  return {
    primaryCategory,
    secondaryCategories,
    confidence: categoryScores[primaryCategory] > 0 ? 0.7 : 0.3,
    keyTopics,
    difficulty,
    studyTime
  };
}

/**
 * Extract key topics from text
 */
function extractKeyTopics(text: string): string[] {
  // Simple keyword extraction - could be enhanced with NLP
  const words = text.toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(word => word.length > 3);
  
  const wordCount: Record<string, number> = {};
  words.forEach(word => {
    wordCount[word] = (wordCount[word] || 0) + 1;
  });
  
  return Object.entries(wordCount)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 5)
    .map(([word]) => word);
}

/**
 * Estimate content difficulty
 */
function estimateDifficulty(text: string): 'beginner' | 'intermediate' | 'advanced' {
  const advancedKeywords = ['theorem', 'hypothesis', 'methodology', 'analysis', 'synthesis', 'evaluation'];
  const intermediateKeywords = ['concept', 'principle', 'theory', 'application', 'process', 'system'];
  
  const advancedCount = advancedKeywords.reduce((count, keyword) => 
    count + (text.toLowerCase().includes(keyword) ? 1 : 0), 0);
  
  const intermediateCount = intermediateKeywords.reduce((count, keyword) => 
    count + (text.toLowerCase().includes(keyword) ? 1 : 0), 0);
  
  if (advancedCount >= 2) return 'advanced';
  if (intermediateCount >= 2) return 'intermediate';
  return 'beginner';
}

/**
 * Get category display info
 */
export function getCategoryInfo(category: CategoryName) {
  return ACADEMIC_CATEGORIES[category] || ACADEMIC_CATEGORIES['General Studies'];
}
