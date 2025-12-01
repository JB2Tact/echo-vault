import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight, Star, Clock, Circle } from 'lucide-react';
import type { Note } from '../types';
import { NoteCard } from './NoteCard';

interface NoteCarouselProps {
  title: string;
  notes: Note[];
  onNoteClick: (note: Note) => void;
  onStarClick?: (note: Note) => void;
  icon?: 'star' | 'clock' | 'mic';
}

const iconMap = {
  star: Star,
  clock: Clock,
  mic: Circle,
};

export const NoteCarousel: React.FC<NoteCarouselProps> = ({
  title,
  notes,
  onNoteClick,
  onStarClick,
  icon,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: 'left' | 'right') => {
    if (!scrollRef.current) return;
    const scrollAmount = 280; // Card width + gap
    const newScrollLeft = scrollRef.current.scrollLeft + (direction === 'left' ? -scrollAmount : scrollAmount);
    scrollRef.current.scrollTo({ left: newScrollLeft, behavior: 'smooth' });
  };

  if (notes.length === 0) return null;

  const IconComponent = icon ? iconMap[icon] : null;

  return (
    <section className="mb-10">
      {/* Header */}
      <div className="flex items-center justify-between mb-5 px-4 md:px-8 max-w-7xl mx-auto">
        <div className="flex items-center gap-3">
          {IconComponent && (
            <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center">
              <IconComponent size={16} className="text-accent" />
            </div>
          )}
          <div>
            <h2 className="text-base md:text-lg font-semibold text-white tracking-tight">
              {title}
            </h2>
            <p className="text-xs text-white/40 mt-0.5">
              {notes.length} {notes.length === 1 ? 'note' : 'notes'}
            </p>
          </div>
        </div>
        
        {/* Navigation arrows - hidden on mobile */}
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
      </div>

      {/* Carousel */}
      <div
        ref={scrollRef}
        className="flex gap-4 overflow-x-auto scroll-container px-4 md:px-8 pb-4"
        role="list"
        aria-label={`${title} notes`}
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
            <NoteCard
              note={note}
              onClick={() => onNoteClick(note)}
              onStarClick={onStarClick ? () => onStarClick(note) : undefined}
              variant="carousel"
            />
          </div>
        ))}
        
        {/* Right padding */}
        <div className="w-4 md:w-8 flex-shrink-0" />
      </div>
    </section>
  );
};
