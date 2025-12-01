import { useState, useRef, useCallback, useEffect } from 'react';

interface PlayerState {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  isLoaded: boolean;
}

export function useAudioPlayer(audioUrl: string | null) {
  const [state, setState] = useState<PlayerState>({
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    isLoaded: false,
  });

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  
  // Use ref to check isPlaying status without causing callback recreation
  const isPlayingRef = useRef(false);
  void isPlayingRef; // Silence unused warning (ref IS used via .current)

  // Initialize audio element
  useEffect(() => {
    if (!audioUrl) {
      setState({
        isPlaying: false,
        currentTime: 0,
        duration: 0,
        isLoaded: false,
      });
      return;
    }

    // Validate blob URL before creating audio element
    if (audioUrl.startsWith('blob:')) {
      // Test if blob URL is still valid
      fetch(audioUrl, { method: 'HEAD' })
        .then(response => {
          if (!response.ok) {
            console.warn('Audio blob URL is no longer valid');
            setState(prev => ({ ...prev, isLoaded: false }));
          }
        })
        .catch(() => {
          console.warn('Audio blob URL check failed');
        });
    }

    const audio = new Audio(audioUrl);
    audioRef.current = audio;

    audio.addEventListener('loadedmetadata', () => {
      setState(prev => ({
        ...prev,
        duration: audio.duration,
        isLoaded: true,
      }));
    });

    audio.addEventListener('ended', () => {
      setState(prev => ({
        ...prev,
        isPlaying: false,
        currentTime: 0,
      }));
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    });

    audio.addEventListener('error', () => {
      const error = audio.error;
      // Code 4 = MEDIA_ERR_SRC_NOT_SUPPORTED (blob URL invalid/revoked)
      if (error?.code === 4) {
        console.warn('Audio not available for this note (blob expired or missing)');
      } else {
        console.error('Audio playback error:', error?.message || 'Unknown error', 'Code:', error?.code);
      }
      setState(prev => ({ ...prev, isLoaded: false }));
    });

    return () => {
      audio.pause();
      audio.src = '';
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [audioUrl]);

  // Update current time during playback - uses ref to avoid recreation
  const updateTime = useCallback(() => {
    if (audioRef.current && isPlayingRef.current) {
      setState(prev => ({
        ...prev,
        currentTime: audioRef.current?.currentTime || 0,
      }));
      animationFrameRef.current = requestAnimationFrame(updateTime);
    }
  }, []); // No dependencies - uses refs

  // Start/stop animation frame based on playing state
  useEffect(() => {
    if (state.isPlaying) {
      isPlayingRef.current = true;
      animationFrameRef.current = requestAnimationFrame(updateTime);
    } else {
      isPlayingRef.current = false;
    }
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [state.isPlaying, updateTime]);

  const play = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.play();
      isPlayingRef.current = true;
      setState(prev => ({ ...prev, isPlaying: true }));
    }
  }, []);

  const pause = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      isPlayingRef.current = false;
      setState(prev => ({ ...prev, isPlaying: false }));
    }
  }, []);

  const toggle = useCallback(() => {
    if (state.isPlaying) {
      pause();
    } else {
      play();
    }
  }, [state.isPlaying, play, pause]);

  const seek = useCallback((time: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = Math.max(0, Math.min(time, state.duration));
      setState(prev => ({ ...prev, currentTime: audioRef.current?.currentTime || 0 }));
    }
  }, [state.duration]);

  const skipForward = useCallback((seconds: number = 10) => {
    seek(state.currentTime + seconds);
  }, [state.currentTime, seek]);

  const skipBackward = useCallback((seconds: number = 10) => {
    seek(state.currentTime - seconds);
  }, [state.currentTime, seek]);

  const downloadAudio = useCallback(() => {
    if (audioUrl) {
      const a = document.createElement('a');
      a.href = audioUrl;
      a.download = `recording-${Date.now()}.webm`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  }, [audioUrl]);

  return {
    isPlaying: state.isPlaying,
    currentTime: state.currentTime,
    duration: state.duration,
    isLoaded: state.isLoaded,
    play,
    pause,
    toggle,
    seek,
    skipForward,
    skipBackward,
    downloadAudio,
  };
}
