import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Play, Pause, Volume2 } from 'lucide-react';
import type { Note } from '../types';
import { formatDuration } from '../utils/formatting';
import { getCategoryInfo, type CategoryName } from '../utils/topicDetection';

interface CategoryCarouselProps {
  category: CategoryName;
  notes: Note[];
  onNoteClick: (note: Note) => void;
  onStarClick?: (note: Note) => void;
}

interface CategoryNoteCardProps {
  note: Note;
  onClick: () => void;
  onPlayToggle: (note: Note) => void;
  isPlaying: boolean;
}

const CategoryNoteCard: React.FC<CategoryNoteCardProps> = ({
  note,
  onClick,
  onPlayToggle,
  isPlaying,
}) => {
  const handlePlayClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onPlayToggle(note);
  };

  return (
    <div
      onClick={onClick}
      className="group relative flex-shrink-0 w-64 bg-white/[0.02] hover:bg-white/[0.05] border border-white/[0.06] hover:border-white/[0.12] rounded-xl p-4 cursor-pointer transition-all duration-300 hover:scale-[1.02] hover:shadow-lg"
    >
      {/* Play button overlay */}
      <div className="absolute top-3 right-3 z-10">
        <button
          onClick={handlePlayClick}
          className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200 ${
            isPlaying
              ? 'bg-accent text-white shadow-glow'
              : 'bg-white/10 text-white/60 opacity-0 group-hover:opacity-100'
          }`}
        >
          {isPlaying ? <Pause size={16} /> : <Play size={16} className="ml-0.5" />}
        </button>
      </div>

      {/* Category badge */}
      {note.category && (
        <div className="inline-flex items-center gap-1.5 px-2 py-1 bg-white/[0.05] rounded-lg mb-3">
          <span className="text-xs">{getCategoryInfo(note.category as CategoryName).icon}</span>
          <span className="text-xs text-white/40 truncate max-w-[100px]">{note.category}</span>
        </div>
      )}

      {/* Title */}
      <h3 className="text-sm font-medium text-white line-clamp-2 mb-2 min-h-[40px]">
        {note.title}
      </h3>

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

      {/* Duration and audio indicator */}
      <div className="flex items-center justify-between mt-auto pt-2 border-t border-white/[0.04]">
        <div className="flex items-center gap-1.5 text-white/40">
          <Volume2 size={12} />
          <span className="text-xs">{formatDuration(note.duration)}</span>
        </div>
        {note.difficulty && (
          <span className={`text-[10px] px-1.5 py-0.5 rounded ${
            note.difficulty === 'advanced' 
              ? 'bg-red-500/10 text-red-400'
              : note.difficulty === 'intermediate'
              ? 'bg-yellow-500/10 text-yellow-400'
              : 'bg-green-500/10 text-green-400'
          }`}>
            {note.difficulty}
          </span>
        )}
      </div>

      {/* Playing indicator */}
      {isPlaying && (
        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent rounded-b-xl">
          <div className="h-full bg-accent animate-pulse" />
        </div>
      )}
    </div>
  );
};

export const CategoryCarousel: React.FC<CategoryCarouselProps> = ({
  category,
  notes,
  onNoteClick,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [playingNoteId, setPlayingNoteId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const categoryInfo = getCategoryInfo(category);

  const scroll = (direction: 'left' | 'right') => {
    if (!scrollRef.current) return;
    const scrollAmount = 280;
    const newScrollLeft = scrollRef.current.scrollLeft + (direction === 'left' ? -scrollAmount : scrollAmount);
    scrollRef.current.scrollTo({ left: newScrollLeft, behavior: 'smooth' });
  };

  const handlePlayToggle = (note: Note) => {
    if (playingNoteId === note.id) {
      // Stop playing
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      setPlayingNoteId(null);
    } else {
      // Stop current audio if playing
      if (audioRef.current) {
        audioRef.current.pause();
      }
      
      // Play new audio
      if (note.audioUrl) {
        const audio = new Audio(note.audioUrl);
        audio.play();
        audio.onended = () => {
          setPlayingNoteId(null);
          audioRef.current = null;
        };
        audioRef.current = audio;
        setPlayingNoteId(note.id);
      }
    }
  };

  if (notes.length === 0) return null;

  return (
    <section className="mb-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 px-4 md:px-8 max-w-7xl mx-auto">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${categoryInfo.color} flex items-center justify-center shadow-lg`}>
            <span className="text-lg">{categoryInfo.icon}</span>
          </div>
          <div>
            <h2 className="text-base md:text-lg font-semibold text-white tracking-tight">
              {category}
            </h2>
            <p className="text-xs text-white/40 mt-0.5">
              {notes.length} {notes.length === 1 ? 'note' : 'notes'}
            </p>
          </div>
        </div>
        
        {/* Navigation arrows */}
        {notes.length > 3 && (
          <div className="hidden md:flex items-center gap-1.5">
            <button
              onClick={() => scroll('left')}
              className="p-2 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] hover:border-white/[0.1] transition-all duration-200"
              aria-label="Scroll left"
            >
              <ChevronLeft size={18} className="text-white/60" />
            </button>
            <button
              onClick={() => scroll('right')}
              className="p-2 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] hover:border-white/[0.1] transition-all duration-200"
              aria-label="Scroll right"
            >
              <ChevronRight size={18} className="text-white/60" />
            </button>
          </div>
        )}
      </div>

      {/* Carousel */}
      <div
        ref={scrollRef}
        className="flex gap-4 overflow-x-auto scroll-container px-4 md:px-8 pb-4"
        role="list"
        aria-label={`${category} notes`}
      >
        {/* Left padding for centering on larger screens */}
        <div className="hidden lg:block w-[calc((100vw-1280px)/2)] flex-shrink-0" />
        
        {notes.map((note, index) => (
          <div 
            key={note.id} 
            role="listitem"
            className="animate-fade-in-up"
            style={{ animationDelay: `${index * 50}ms` }}
          >
            <CategoryNoteCard
              note={note}
              onClick={() => onNoteClick(note)}
              onPlayToggle={handlePlayToggle}
              isPlaying={playingNoteId === note.id}
            />
          </div>
        ))}
        
        {/* Right padding */}
        <div className="w-4 md:w-8 flex-shrink-0" />
      </div>
    </section>
  );
};
