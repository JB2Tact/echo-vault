/**
 * Network connectivity detection utility
 */

/**
 * Check if the browser is online
 */
export function isOnline(): boolean {
  return navigator.onLine;
}

/**
 * Check actual network connectivity by making a lightweight request
 */
export async function checkConnectivity(): Promise<boolean> {
  if (!navigator.onLine) {
    return false;
  }

  try {
    // Try to fetch a small resource to verify actual connectivity
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    await fetch('https://www.google.com/generate_204', {
      method: 'HEAD',
      mode: 'no-cors',
      cache: 'no-cache',
      signal: controller.signal,
    });

    clearTimeout(timeoutId);
    return true;
  } catch {
    // If Google fails, try another endpoint
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);

      await fetch('https://dns.google/resolve?name=google.com', {
        method: 'HEAD',
        mode: 'no-cors',
        cache: 'no-cache',
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      return true;
    } catch {
      return navigator.onLine; // Fall back to browser's online status
    }
  }
}

/**
 * Subscribe to online/offline events
 */
export function onNetworkChange(callback: (isOnline: boolean) => void): () => void {
  const handleOnline = () => callback(true);
  const handleOffline = () => callback(false);

  window.addEventListener('online', handleOnline);
  window.addEventListener('offline', handleOffline);

  return () => {
    window.removeEventListener('online', handleOnline);
    window.removeEventListener('offline', handleOffline);
  };
}

/**
 * Get network status with detailed info
 */
export interface NetworkStatus {
  online: boolean;
  type: 'wifi' | 'cellular' | 'ethernet' | 'unknown';
  effectiveType: '4g' | '3g' | '2g' | 'slow-2g' | 'unknown';
}

export function getNetworkStatus(): NetworkStatus {
  const connection = (navigator as unknown as { connection?: { type?: string; effectiveType?: string } }).connection;
  
  return {
    online: navigator.onLine,
    type: (connection?.type as NetworkStatus['type']) || 'unknown',
    effectiveType: (connection?.effectiveType as NetworkStatus['effectiveType']) || 'unknown',
  };
}
