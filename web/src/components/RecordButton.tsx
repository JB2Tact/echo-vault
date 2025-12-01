import React from 'react';
import { Circle, Square, Plus } from 'lucide-react';

interface RecordButtonProps {
  isRecording: boolean;
  onClick: () => void;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const RecordButton: React.FC<RecordButtonProps> = ({
  isRecording,
  onClick,
  disabled = false,
  size = 'lg',
}) => {
  const sizeClasses = {
    sm: 'w-12 h-12',
    md: 'w-14 h-14',
    lg: 'w-16 h-16',
  };

  const iconSize = {
    sm: 18,
    md: 22,
    lg: 26,
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`
        relative ${sizeClasses[size]} rounded-2xl
        flex items-center justify-center
        transition-all duration-300 ease-out
        ${isRecording 
          ? 'bg-red-500 hover:bg-red-400 shadow-[0_0_30px_rgba(239,68,68,0.5)]' 
          : 'bg-gradient-to-br from-accent to-glow-purple hover:shadow-glow-lg hover:scale-105'
        }
        disabled:opacity-50 disabled:cursor-not-allowed
        focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-dark-950
      `}
      aria-label={isRecording ? 'Stop recording' : 'Start recording'}
    >
      {/* Pulse rings when recording */}
      {isRecording && (
        <>
          <span className="absolute inset-0 rounded-2xl bg-red-500 pulse-ring" />
          <span className="absolute inset-0 rounded-2xl bg-red-500 pulse-ring" style={{ animationDelay: '0.5s' }} />
        </>
      )}

      {/* Icon */}
      <span className="relative z-10">
        {isRecording ? (
          <Square size={iconSize[size]} className="fill-white text-white" />
        ) : (
          <Circle size={iconSize[size]} className="text-white" />
        )}
      </span>
    </button>
  );
};

// Floating record button for home screen
export const FloatingRecordButton: React.FC<{
  onClick: () => void;
}> = ({ onClick }) => {
  return (
    <div className="fixed bottom-8 right-8 z-50 group">
      {/* Glow effect */}
      <div className="absolute inset-0 bg-accent/30 blur-2xl rounded-full opacity-60 group-hover:opacity-100 transition-opacity duration-300" />
      
      {/* Button */}
      <button
        onClick={onClick}
        className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-accent via-accent to-glow-purple flex items-center justify-center shadow-glow hover:shadow-glow-lg hover:scale-105 transition-all duration-300"
        aria-label="Create new recording"
      >
        <Plus size={28} className="text-white" strokeWidth={2.5} />
      </button>
      
      {/* Label */}
      <span className="absolute -bottom-7 left-1/2 -translate-x-1/2 text-xs text-white/50 font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-200">
        New Note
      </span>
    </div>
  );
};
