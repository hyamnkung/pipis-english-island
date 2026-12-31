import React from 'react';
import { Mic, Square, Loader2, Headphones } from 'lucide-react';

export type MicPhase = 'waiting' | 'ready' | 'starting' | 'listening';

interface MicControlProps {
  phase: MicPhase;
  volume?: number; // 0..1 live mic energy
  readyLabel: string; // e.g. 'Tap & Say “blue”'
  listeningLabel: string; // e.g. 'SPEAK NOW! Say “blue”'
  stopMode?: boolean; // true when tapping again stops recording (e.g. ApplyGame)
  accentColor?: string; // default '#FF8A65'
  disabled?: boolean;
  onPress: () => void;
}

// Unified, unmistakable 4-state Microphone UI shared across ALL voice games!
export const MicControl: React.FC<MicControlProps> = ({
  phase,
  volume = 0,
  readyLabel,
  listeningLabel,
  stopMode = false,
  accentColor = '#FF8A65',
  disabled = false,
  onPress,
}) => {
  const isWaiting = phase === 'waiting';
  const isStarting = phase === 'starting';
  const isListening = phase === 'listening';

  // 5 live voice equalizer bar heights reacting immediately to child's voice
  const barScales = [0.55, 0.85, 1.0, 0.85, 0.55];

  return (
    <div className="flex flex-col items-center gap-2.5">
      {/* Unmistakable LIVE Status Banner right above the button */}
      {isListening ? (
        <div className="flex items-center gap-2.5 rounded-full border-4 border-white bg-[#2E7D32] px-5 py-1.5 text-base font-black text-white shadow-xl animate-pop-in">
          <span className="h-3.5 w-3.5 rounded-full bg-[#FF5252] animate-ping" />
          <span>{listeningLabel}</span>
          {/* Live 5-Bar Equalizer proving the mic hears the child! */}
          <div className="ml-1 flex h-6 items-end gap-1">
            {barScales.map((s, idx) => {
              const h = Math.max(22, Math.min(100, Math.round((0.18 + volume * 1.15) * s * 100)));
              return (
                <span
                  key={idx}
                  className="w-1.5 rounded-full bg-[#FFD54F] transition-all duration-75"
                  style={{ height: `${h}%` }}
                />
              );
            })}
          </div>
        </div>
      ) : isStarting ? (
        <div className="flex items-center gap-2 rounded-full border-4 border-white bg-[#FFB74D] px-5 py-1.5 text-base font-black text-white shadow-lg">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Opening Mic... Wait a moment</span>
        </div>
      ) : isWaiting ? (
        <div className="flex items-center gap-2 rounded-full border-4 border-white bg-white/90 px-5 py-1.5 text-sm font-black text-[#7A7267] shadow">
          <Headphones className="h-4 w-4 text-[#4FC3F7]" />
          <span>Listen first...</span>
        </div>
      ) : (
        <div className="flex items-center gap-1.5 rounded-full border-2 border-white bg-white/90 px-4 py-1 text-sm font-black text-[#FF7043] shadow">
          <span>👇</span>
          <span>Tap mic when ready!</span>
        </div>
      )}

      {/* Main Big Touch-Friendly Microphone Pill Button */}
      <div className="relative flex items-center justify-center">
        {isListening && (
          <>
            <div className="pointer-events-none absolute -inset-3 rounded-full bg-[#4CAF50]/35 animate-ripple" />
            <div
              className="pointer-events-none absolute rounded-full bg-[#FFD54F]/40 transition-all duration-75"
              style={{
                inset: `-${Math.round(6 + volume * 22)}px`,
              }}
            />
          </>
        )}

        <button
          type="button"
          onClick={onPress}
          disabled={disabled || isStarting}
          style={{
            backgroundColor: isListening
              ? stopMode
                ? '#EF5350'
                : '#43A047'
              : isStarting
              ? '#FFB74D'
              : isWaiting
              ? '#B0BEC5'
              : accentColor,
          }}
          className={`jelly-btn relative z-10 flex h-20 min-w-[240px] items-center justify-center gap-3 rounded-full border-6 border-white px-8 text-xl font-black text-white shadow-2xl transition-all ${
            phase === 'ready' ? 'animate-breathe' : ''
          } ${isListening ? 'scale-105' : ''}`}
        >
          {isStarting ? (
            <>
              <Loader2 className="h-8 w-8 animate-spin" />
              <span>Opening Mic...</span>
            </>
          ) : isListening ? (
            stopMode ? (
              <>
                <Square className="h-7 w-7 fill-current" />
                <span>Tap When Done</span>
              </>
            ) : (
              <>
                <Mic className="h-8 w-8 animate-bounce" />
                <span>Mic ON · Speak Now!</span>
              </>
            )
          ) : isWaiting ? (
            <>
              <Headphones className="h-7 w-7" />
              <span>Listen to Pipi...</span>
            </>
          ) : (
            <>
              <Mic className="h-8 w-8" />
              <span>{readyLabel}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
