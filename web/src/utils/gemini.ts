/**
 * Google Gemini API for intelligent summarization
 * 
 * Get a free API key at: https://makersuite.google.com/app/apikey
 */

import { checkConnectivity, isOnline } from './network';

const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';

// Store API key in localStorage
const API_KEY_STORAGE_KEY = 'echovault_gemini_key';

export function getGeminiApiKey(): string | null {
  return localStorage.getItem(API_KEY_STORAGE_KEY);
}

export function setGeminiApiKey(key: string): void {
  localStorage.setItem(API_KEY_STORAGE_KEY, key);
}

export function clearGeminiApiKey(): void {
  localStorage.removeItem(API_KEY_STORAGE_KEY);
}

export function hasGeminiApiKey(): boolean {
  const key = getGeminiApiKey();
  return !!key && key.trim().length > 10;
}

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
    finishReason?: string;
  }>;
  error?: {
    message: string;
    code?: number;
  };
  promptFeedback?: {
    blockReason?: string;
  };
}

/**
 * Build the summarization prompt for beautiful academic-style bullet points
 */
function buildPrompt(transcription: string): string {
  return `You are an expert academic assistant that creates beautiful, comprehensive study summaries.

TASK: Transform this transcription into stunning, well-organized bullet points that would be perfect for studying.

FORMATTING REQUIREMENTS:
• Use beautiful bullet points with "•" symbols
• Create 4-8 comprehensive bullet points
• Each bullet should be substantial (2-3 sentences when needed)
• Use clear, academic language that's still accessible
• Include specific details, examples, and key concepts
• Organize from most important to supporting details
• Make it visually appealing and easy to scan

CONTENT REQUIREMENTS:
• Extract ALL key concepts and important information
• Include specific examples, numbers, or data mentioned
• Highlight relationships between ideas
• Note any actionable insights or takeaways
• Preserve technical terminology when important
• Add context that makes concepts clearer

TRANSCRIPTION TO SUMMARIZE:
"${transcription}"

Create a beautiful, comprehensive bullet-point summary:`;
}

/**
 * Generate a summary using Gemini API
 */
export async function summarizeWithGemini(transcription: string): Promise<string> {
  const apiKey = getGeminiApiKey();
  
  if (!apiKey || apiKey.trim().length < 10) {
    throw new Error('Gemini API key not configured. Please add your API key in Settings.');
  }


  // Check network connectivity
  if (!isOnline()) {
    throw new Error('No internet connection. Please check your network and try again.');
  }

  // Verify actual connectivity (non-blocking warning)
  const hasConnectivity = await checkConnectivity();
  if (!hasConnectivity) {
    console.warn('Network connectivity check failed, attempting API call anyway...');
  }

  const prompt = buildPrompt(transcription);

  console.log('=== Gemini API Request ===');
  console.log('Transcription length:', transcription.length);
  console.log('Prompt length:', prompt.length);

  // Add timeout to prevent hanging (30 seconds)
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000);

  try {
    const response = await fetch(`${GEMINI_API_URL}?key=${apiKey.trim()}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: prompt
          }]
        }],
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 1024,
          topP: 0.9,
          topK: 40,
        },
        safetySettings: [
          { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
          { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
          { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
          { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' }
        ]
      }),
      signal: controller.signal,
    });
    
    clearTimeout(timeoutId);

    console.log('Response status:', response.status);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: { message: 'Unknown error' } }));
      const errorMessage = errorData.error?.message || `HTTP ${response.status}`;
      console.error('Gemini API error:', response.status, errorMessage);
      
      // User-friendly error messages
      if (response.status === 400) {
        throw new Error('Invalid request. The transcription may contain unsupported content.');
      } else if (response.status === 401 || response.status === 403) {
        throw new Error('Invalid API key. Please check your Gemini API key in Settings.');
      } else if (response.status === 429) {
        throw new Error('Rate limit exceeded. Please wait a moment and try again.');
      } else if (response.status >= 500) {
        throw new Error('Gemini service is temporarily unavailable. Please try again later.');
      }
      
      throw new Error(`Gemini API error: ${errorMessage}`);
    }

    const data: GeminiResponse = await response.json();
    
    // Check for content blocking
    if (data.promptFeedback?.blockReason) {
      console.error('Content blocked:', data.promptFeedback.blockReason);
      throw new Error('Content was blocked by safety filters. Try editing the transcription.');
    }

    // Check finish reason
    const finishReason = data.candidates?.[0]?.finishReason;
    if (finishReason && finishReason !== 'STOP') {
      console.warn('Non-standard finish reason:', finishReason);
      if (finishReason === 'SAFETY') {
        throw new Error('Content was blocked by safety filters.');
      }
    }

    const summary = data.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!summary || summary.trim().length === 0) {
      console.error('Empty response from Gemini:', JSON.stringify(data).substring(0, 500));
      throw new Error('Gemini returned an empty summary. Please try again.');
    }

    console.log('=== Gemini API Success ===');
    console.log('Summary length:', summary.length);
    console.log('Summary preview:', summary.substring(0, 100));

    return summary.trim();
    
  } catch (error) {
    clearTimeout(timeoutId);
    
    // Handle timeout
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Request timed out. Please try again.');
    }
    
    // Re-throw with context if it's a network error
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new Error('Network error. Please check your internet connection.');
    }
    throw error;
  }
}

/**
 * Check if Gemini is available and properly configured
 */
export function isGeminiAvailable(): boolean {
  return hasGeminiApiKey() && isOnline();
}

/**
 * Preset prompts for common use cases
 */
export const AI_PROMPT_PRESETS = [
  {
    id: 'summarize',
    label: 'Summarize',
    icon: '📝',
    prompt: 'Create a concise summary of the main points in this text. Use clear bullet points.',
  },
  {
    id: 'qa',
    label: 'Q&A Format',
    icon: '❓',
    prompt: 'Convert this content into a Q&A study format with 5-8 questions and detailed answers. Format each as "Q: [question]" followed by "A: [answer]".',
  },
  {
    id: 'keypoints',
    label: 'Key Points',
    icon: '🎯',
    prompt: 'Extract the 5 most important key points from this text. Number them and explain why each is significant.',
  },
  {
    id: 'explain',
    label: 'Explain Simply',
    icon: '💡',
    prompt: 'Explain this content in simple terms that a beginner could understand. Use analogies and examples where helpful.',
  },
  {
    id: 'outline',
    label: 'Study Outline',
    icon: '📋',
    prompt: 'Create a structured study outline with main topics, subtopics, and key details. Use hierarchical numbering (1, 1.1, 1.2, etc.).',
  },
  {
    id: 'actionitems',
    label: 'Action Items',
    icon: '✅',
    prompt: 'Extract all action items, tasks, and to-dos mentioned in this content. List them with checkboxes (☐) and priority levels.',
  },
  {
    id: 'concepts',
    label: 'Key Concepts',
    icon: '🧠',
    prompt: 'Identify and define all key concepts, terms, and vocabulary from this content. Format as a glossary with clear definitions.',
  },
  {
    id: 'practice',
    label: 'Practice Problems',
    icon: '📝',
    prompt: `Generate 5 practice problems from this content with increasing difficulty.

For each problem:
1. State the problem clearly
2. Indicate difficulty (Easy/Medium/Hard)
3. Provide a detailed solution below a "---" divider

Include a mix of:
- Direct application problems
- Critical thinking questions
- Real-world scenario problems`,
  },
  {
    id: 'cheatsheet',
    label: 'Exam Cheat Sheet',
    icon: '📋',
    prompt: `Create a dense, one-page EXAM CHEAT SHEET from this content.

Include:
• **KEY FORMULAS** - All important formulas with brief explanations
• **CORE CONCEPTS** - Main ideas in 1-2 sentences each  
• **DEFINITIONS** - Critical terms with concise definitions
• **COMMON MISTAKES** - Things to watch out for
• **QUICK TIPS** - Exam strategies and shortcuts

Make it scannable and exam-ready! Use abbreviations where clear.`,
  },
  {
    id: 'compare',
    label: 'Compare Topics',
    icon: '⚖️',
    prompt: 'Identify the main topics/concepts in this content and create a comparison table showing similarities, differences, pros/cons, or relationships between them.',
  },
];

export type PromptPresetId = typeof AI_PROMPT_PRESETS[number]['id'];

/**
 * Process transcription with a custom prompt using Gemini API
 */
export async function processWithCustomPrompt(
  transcription: string,
  userPrompt: string
): Promise<string> {
  const apiKey = getGeminiApiKey();
  
  if (!apiKey || apiKey.trim().length < 10) {
    throw new Error('Gemini API key not configured. Please add your API key in Settings.');
  }

  if (!isOnline()) {
    throw new Error('No internet connection. Please check your network and try again.');
  }

  const hasConnectivity = await checkConnectivity();
  if (!hasConnectivity) {
    console.warn('Network connectivity check failed, attempting API call anyway...');
  }

  // Build the prompt with user's custom instruction
  const fullPrompt = `You are an intelligent AI assistant helping a user process their voice note transcription.

USER'S REQUEST:
${userPrompt}

TRANSCRIPTION CONTENT:
"${transcription}"

Please process the transcription according to the user's request above. Be thorough, helpful, and format your response clearly.`;

  console.log('=== Gemini Custom Prompt Request ===');
  console.log('User prompt:', userPrompt.substring(0, 100));
  console.log('Transcription length:', transcription.length);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 45000); // 45 second timeout for longer responses

  try {
    const response = await fetch(`${GEMINI_API_URL}?key=${apiKey.trim()}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: fullPrompt
          }]
        }],
        generationConfig: {
          temperature: 0.7, // Slightly higher for more creative responses
          maxOutputTokens: 2048, // Allow longer responses
          topP: 0.9,
          topK: 40,
        },
        safetySettings: [
          { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
          { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
          { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
          { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' }
        ]
      }),
      signal: controller.signal,
    });
    
    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: { message: 'Unknown error' } }));
      const errorMessage = errorData.error?.message || `HTTP ${response.status}`;
      
      if (response.status === 400) {
        throw new Error('Invalid request. The content may contain unsupported characters.');
      } else if (response.status === 401 || response.status === 403) {
        throw new Error('Invalid API key. Please check your Gemini API key in Settings.');
      } else if (response.status === 429) {
        throw new Error('Rate limit exceeded. Please wait a moment and try again.');
      } else if (response.status >= 500) {
        throw new Error('Gemini service is temporarily unavailable. Please try again later.');
      }
      
      throw new Error(`Gemini API error: ${errorMessage}`);
    }

    const data: GeminiResponse = await response.json();
    
    if (data.promptFeedback?.blockReason) {
      throw new Error('Content was blocked by safety filters. Try rephrasing your request.');
    }

    const finishReason = data.candidates?.[0]?.finishReason;
    if (finishReason && finishReason !== 'STOP') {
      if (finishReason === 'SAFETY') {
        throw new Error('Content was blocked by safety filters.');
      }
    }

    const result = data.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!result || result.trim().length === 0) {
      throw new Error('Gemini returned an empty response. Please try again.');
    }

    console.log('=== Gemini Custom Prompt Success ===');
    console.log('Response length:', result.length);

    return result.trim();
    
  } catch (error) {
    clearTimeout(timeoutId);
    
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Request timed out. Please try again.');
    }
    
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new Error('Network error. Please check your internet connection.');
    }
    throw error;
  }
}
