import React from 'react';

interface WaveformProps {
  samples: number[];
  width?: number;
  height?: number;
  color?: string;
  progress?: number; // 0 to 1
  animated?: boolean;
  onClick?: (progress: number) => void;
  className?: string;
}

export const Waveform: React.FC<WaveformProps> = ({
  samples,
  width = 200,
  height = 60,
  color = '#E50914',
  progress = 0,
  animated = false,
  onClick,
  className = '',
}) => {
  const barCount = samples.length || 50;
  const barWidth = Math.max(2, (width / barCount) - 1);
  const gap = 1;

  const handleClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!onClick) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const clickProgress = x / rect.width;
    onClick(Math.max(0, Math.min(1, clickProgress)));
  };

  // Generate default samples if empty
  const displaySamples = samples.length > 0 
    ? samples 
    : Array(50).fill(0).map(() => Math.random() * 0.5 + 0.25);

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={`${className} ${onClick ? 'cursor-pointer' : ''}`}
      onClick={handleClick}
      role={onClick ? 'slider' : 'img'}
      aria-label="Audio waveform"
      aria-valuenow={progress * 100}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      {displaySamples.map((sample, index) => {
        const barHeight = Math.max(4, sample * height * 0.9);
        const x = index * (barWidth + gap);
        const y = (height - barHeight) / 2;
        const isPlayed = (index / displaySamples.length) <= progress;
        
        return (
          <rect
            key={index}
            x={x}
            y={y}
            width={barWidth}
            height={barHeight}
            rx={barWidth / 2}
            fill={isPlayed ? color : '#444'}
            className={animated ? 'waveform-bar-animated' : ''}
            style={animated ? { animationDelay: `${index * 20}ms` } : undefined}
          />
        );
      })}
    </svg>
  );
};

// Mini waveform for cards
export const MiniWaveform: React.FC<{ samples: number[]; className?: string }> = ({
  samples,
  className = '',
}) => {
  return (
    <Waveform
      samples={samples}
      width={120}
      height={32}
      color="#666"
      className={className}
    />
  );
};
