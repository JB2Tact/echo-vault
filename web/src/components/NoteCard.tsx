import React, { useState, useRef, useEffect } from 'react';
import { Star, Clock, Play, Pause, Volume2 } from 'lucide-react';
import type { Note } from '../types';
import { MiniWaveform } from './Waveform';
import { formatDuration, formatRelativeTime, truncateText } from '../utils/formatting';
import { getCategoryInfo, type CategoryName } from '../utils/topicDetection';

interface NoteCardProps {
  note: Note;
  onClick: () => void;
  onStarClick?: () => void;
  variant?: 'carousel' | 'grid';
}

export const NoteCard: React.FC<NoteCardProps> = ({
  note,
  onClick,
  onStarClick,
  variant = 'carousel',
}) => {
  const isCarousel = variant === 'carousel';
  
  const handleStarClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onStarClick?.();
  };

  return (
    <article
      onClick={onClick}
      onKeyDown={(e) => e.key === 'Enter' && onClick()}
      tabIndex={0}
      role="button"
      aria-label={`Open note: ${note.title}`}
      className={`
        relative overflow-hidden cursor-pointer group
        bg-white/[0.02] hover:bg-white/[0.04]
        border border-white/[0.06] hover:border-white/[0.12]
        rounded-2xl
        transition-all duration-300 ease-out
        hover:shadow-[0_20px_40px_rgba(0,0,0,0.3)]
        hover:-translate-y-1
        ${isCarousel ? 'w-[260px] h-[160px] flex-shrink-0' : 'w-full h-[180px]'}
      `}
    >
      {/* Gradient glow on hover */}
      <div className="absolute -inset-px rounded-2xl bg-gradient-to-r from-accent/20 via-glow-purple/10 to-accent/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 blur-sm" />
      
      {/* Inner container */}
      <div className="relative h-full rounded-2xl overflow-hidden">
        {/* Waveform background */}
        <div className="absolute inset-0 flex items-center justify-center opacity-20 group-hover:opacity-30 transition-opacity duration-300">
          <MiniWaveform samples={note.waveformData} />
        </div>

        {/* Subtle gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-dark-950/95 via-dark-950/60 to-transparent" />

        {/* Content */}
        <div className="relative h-full p-4 flex flex-col justify-between">
          {/* Top row */}
          <div className="flex items-start justify-between">
            {/* Duration badge */}
            <div className="flex items-center gap-1.5 bg-accent/20 backdrop-blur-sm px-2.5 py-1 rounded-lg text-xs font-medium text-accent-hover border border-accent/20">
              <Clock size={11} />
              {formatDuration(note.duration)}
            </div>

            {/* Star button */}
            {onStarClick && (
              <button
                onClick={handleStarClick}
                className="p-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.06] transition-all duration-200"
                aria-label={note.isStarred ? 'Remove from starred' : 'Add to starred'}
              >
                <Star
                  size={14}
                  className={note.isStarred ? 'fill-amber-400 text-amber-400' : 'text-white/40'}
                />
              </button>
            )}
          </div>

          {/* Bottom content */}
          <div className="space-y-2">
            {/* Title */}
            <h3 className="font-semibold text-sm text-white/90 line-clamp-2 leading-snug">
              {note.title}
            </h3>

            {/* Preview text */}
            <p className="text-xs text-white/40 line-clamp-2 leading-relaxed">
              {truncateText(note.summary || note.transcription, 80)}
            </p>

            {/* Footer */}
            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-white/30 font-medium">
                {formatRelativeTime(note.createdAt)}
              </span>
              
              {/* Play indicator */}
              <div className="flex items-center gap-1.5 text-accent opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                <Play size={12} className="fill-current" />
                <span className="text-[11px] font-medium">Play</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Accent line */}
      <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-accent via-glow-purple to-accent transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left" />
    </article>
  );
};

// Grid variant for All Notes section
export const NoteCardGrid: React.FC<NoteCardProps> = (props) => {
  return <NoteCard {...props} variant="grid" />;
};

// Card with inline audio playback for categories
interface NoteCardWithAudioProps extends NoteCardProps {
  showCategory?: boolean;
}

export const NoteCardWithAudio: React.FC<NoteCardWithAudioProps> = ({
  note,
  onClick,
  onStarClick,
  showCategory = true,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Ensure audio is stopped and cleaned up when the component unmounts
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const handlePlayToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    
    if (isPlaying) {
      audioRef.current?.pause();
      audioRef.current = null;
      setIsPlaying(false);
    } else {
      if (note.audioUrl) {
        const audio = new Audio(note.audioUrl);
        audio.play();
        audio.onended = () => {
          setIsPlaying(false);
          audioRef.current = null;
        };
        audioRef.current = audio;
        setIsPlaying(true);
      }
    }
  };

  const handleStarClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onStarClick?.();
  };

  const categoryInfo = note.category ? getCategoryInfo(note.category as CategoryName) : null;

  return (
    <article
      onClick={onClick}
      className="relative group bg-white/[0.02] hover:bg-white/[0.05] border border-white/[0.06] hover:border-white/[0.12] rounded-xl p-4 cursor-pointer transition-all duration-300 hover:scale-[1.02]"
    >
      {/* Play button */}
      <button
        onClick={handlePlayToggle}
        className={`absolute top-3 right-3 z-10 w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200 ${
          isPlaying
            ? 'bg-accent text-white shadow-glow'
            : 'bg-white/10 text-white/60 opacity-0 group-hover:opacity-100'
        }`}
      >
        {isPlaying ? <Pause size={16} /> : <Play size={16} className="ml-0.5" />}
      </button>

      {/* Category badge */}
      {showCategory && note.category && categoryInfo && (
        <div className="flex items-center gap-1.5 mb-3">
          <div className={`w-6 h-6 rounded-lg bg-gradient-to-br ${categoryInfo.color} flex items-center justify-center`}>
            <span className="text-xs">{categoryInfo.icon}</span>
          </div>
          <span className="text-xs text-white/40">{note.category}</span>
        </div>
      )}

      {/* Title */}
      <h3 className="text-sm font-medium text-white line-clamp-2 mb-2 pr-10">
        {note.title}
      </h3>

      {/* Summary preview */}
      <p className="text-xs text-white/40 line-clamp-2 mb-3">
        {truncateText(note.summary || note.transcription, 100)}
      </p>

      {/* Key topics */}
      {note.keyTopics && note.keyTopics.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-3">
          {note.keyTopics.slice(0, 3).map((topic, idx) => (
            <span
              key={idx}
              className="px-1.5 py-0.5 bg-accent/10 text-accent text-[10px] rounded"
            >
              {topic}
            </span>
          ))}
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between pt-2 border-t border-white/[0.04]">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 text-white/40">
            <Volume2 size={12} />
            <span className="text-xs">{formatDuration(note.duration)}</span>
          </div>
          <span className="text-[10px] text-white/30">{formatRelativeTime(note.createdAt)}</span>
        </div>

        {onStarClick && (
          <button
            onClick={handleStarClick}
            className="p-1.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] transition-colors"
          >
            <Star
              size={12}
              className={note.isStarred ? 'fill-amber-400 text-amber-400' : 'text-white/40'}
            />
          </button>
        )}
      </div>

      {/* Playing indicator */}
      {isPlaying && (
        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent rounded-b-xl overflow-hidden">
          <div className="h-full bg-accent animate-pulse" />
        </div>
      )}
    </article>
  );
};
