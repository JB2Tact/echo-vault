// Format duration in seconds to MM:SS or HH:MM:SS
export function formatDuration(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

// Format date to relative time (e.g., "2 hours ago")
export function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSecs < 60) {
    return 'Just now';
  } else if (diffMins < 60) {
    return `${diffMins} minute${diffMins === 1 ? '' : 's'} ago`;
  } else if (diffHours < 24) {
    return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`;
  } else if (diffDays < 7) {
    return `${diffDays} day${diffDays === 1 ? '' : 's'} ago`;
  } else {
    return formatFullDate(dateString);
  }
}

// Format date to full date string
export function formatFullDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// Truncate text with ellipsis
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - 3).trim() + '...';
}

// Generate note title from transcription
export function generateNoteTitle(transcription: string): string {
  if (!transcription || transcription.trim().length === 0) {
    return `Note ${new Date().toLocaleDateString()}`;
  }

  // Take first sentence or first few words
  const firstSentence = transcription.split(/[.!?]/)[0].trim();
  
  if (firstSentence.length <= 50) {
    return firstSentence || `Note ${new Date().toLocaleDateString()}`;
  }

  // Truncate to ~50 chars at word boundary
  const words = firstSentence.split(' ');
  let title = '';
  
  for (const word of words) {
    if ((title + ' ' + word).length > 47) break;
    title += (title ? ' ' : '') + word;
  }

  return title + '...' || `Note ${new Date().toLocaleDateString()}`;
}

// Generate UUID
export function generateId(): string {
  return crypto.randomUUID();
}
