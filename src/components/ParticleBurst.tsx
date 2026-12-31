import React from 'react';

export interface BurstEvent {
  id: number;
  x: number; // percentage 0..100
  y: number; // percentage 0..100
}

interface ParticleBurstProps {
  bursts: BurstEvent[];
}

const PARTICLES = [
  { emoji: '⭐', tx: '-70px', ty: '-65px' },
  { emoji: '✨', tx: '75px', ty: '-60px' },
  { emoji: '🌟', tx: '-85px', ty: '15px' },
  { emoji: '💫', tx: '85px', ty: '20px' },
  { emoji: '💛', tx: '-40px', ty: '-95px' },
  { emoji: '✨', tx: '45px', ty: '-90px' },
  { emoji: '⭐', tx: '0px', ty: '-105px' },
  { emoji: '🎉', tx: '0px', ty: '65px' },
];

export const ParticleBurst: React.FC<ParticleBurstProps> = ({ bursts }) => {
  return (
    <div className="pointer-events-none absolute inset-0 z-40 overflow-hidden">
      {bursts.map((b) => (
        <div
          key={b.id}
          style={{ left: `${b.x}%`, top: `${b.y}%` }}
          className="absolute -translate-x-1/2 -translate-y-1/2"
        >
          {PARTICLES.map((p, i) => (
            <span
              key={i}
              className="absolute text-3xl animate-sparkle-burst"
              style={
                {
                  '--tx': p.tx,
                  '--ty': p.ty,
                  animationDelay: `${i * 25}ms`,
                } as React.CSSProperties
              }
            >
              {p.emoji}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
};
