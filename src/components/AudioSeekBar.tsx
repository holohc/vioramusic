import React, { useState, useRef, useEffect, useCallback } from 'react';

interface AudioSeekBarProps {
  currentTime: number;
  duration: number;
  onSeek: (seconds: number) => void;
  showTimeLabels?: boolean;
  className?: string;
}

export const AudioSeekBar: React.FC<AudioSeekBarProps> = ({
  currentTime,
  duration,
  onSeek,
  showTimeLabels = true,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragProgress, setDragProgress] = useState(0); // 0 to 1
  const [dragTime, setDragTime] = useState(0);

  const formatTime = (seconds: number) => {
    if (!seconds || isNaN(seconds) || seconds < 0) return '0:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const calculateProgressFromPointer = useCallback(
    (clientX: number): number => {
      if (!containerRef.current) return 0;
      const rect = containerRef.current.getBoundingClientRect();
      const clickX = clientX - rect.left;
      return Math.max(0, Math.min(1, clickX / rect.width));
    },
    []
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (duration <= 0) return;
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);

    const progress = calculateProgressFromPointer(e.clientX);
    setDragProgress(progress);
    setDragTime(progress * duration);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || duration <= 0) return;
    const progress = calculateProgressFromPointer(e.clientX);
    setDragProgress(progress);
    setDragTime(progress * duration);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    const finalProgress = calculateProgressFromPointer(e.clientX);
    const targetSeconds = finalProgress * duration;
    onSeek(targetSeconds);
  };

  const handlePointerCancel = () => {
    setIsDragging(false);
  };

  // Effective values
  const activeProgress = isDragging
    ? dragProgress
    : duration > 0
    ? Math.max(0, Math.min(1, currentTime / duration))
    : 0;

  const displayCurrentTime = isDragging ? dragTime : currentTime;

  return (
    <div className={`w-full select-none ${className}`}>
      {/* Scrubber Track Container */}
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        className="group relative w-full h-3 flex items-center cursor-pointer touch-none"
      >
        {/* Track Background */}
        <div className="w-full h-1 group-hover:h-2 rounded-full bg-zinc-800 transition-all duration-150 relative overflow-hidden">
          {/* Filled Progress */}
          <div
            className="h-full rounded-full bg-gradient-to-r from-violet-500 via-indigo-400 to-cyan-400 relative"
            style={{ width: `${activeProgress * 100}%` }}
          />
        </div>

        {/* Thumb & Hover Indicator */}
        <div
          className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-white shadow-md shadow-violet-900/50 border border-violet-400 transition-transform ${
            isDragging ? 'scale-125 opacity-100' : 'opacity-0 group-hover:opacity-100 group-hover:scale-100'
          }`}
          style={{ left: `${activeProgress * 100}%` }}
        />

        {/* Floating Tooltip when Dragging */}
        {isDragging && (
          <div
            className="absolute -top-7 -translate-x-1/2 px-2 py-0.5 rounded-md bg-violet-950 border border-violet-500 text-white font-mono text-[10px] shadow-lg pointer-events-none animate-in fade-in zoom-in-95 duration-100"
            style={{ left: `${activeProgress * 100}%` }}
          >
            {formatTime(dragTime)}
          </div>
        )}
      </div>

      {/* Timestamp row */}
      {showTimeLabels && (
        <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400 px-0.5 mt-0.5">
          <span className={isDragging ? 'text-violet-400 font-bold' : ''}>
            {formatTime(displayCurrentTime)}
          </span>
          <span className="text-zinc-500">{formatTime(duration)}</span>
        </div>
      )}
    </div>
  );
};
