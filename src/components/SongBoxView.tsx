import React, { useState, useRef, useEffect } from 'react';
import { ArrowLeft, Play, Square, Music } from 'lucide-react';
import { CURRICULUM_UNITS, CurriculumUnit } from '../data/curriculum';
import { audioEngine } from '../engine/audioEngine';
import { PipiMascot } from './PipiMascot';
import { SingingBluebird } from './SingingBluebird';

interface SongBoxViewProps {
  onBack: () => void;
}

export const SongBoxView: React.FC<SongBoxViewProps> = ({ onBack }) => {
  const [selectedUnit, setSelectedUnit] = useState<CurriculumUnit>(CURRICULUM_UNITS[0]);
  const [playingLine, setPlayingLine] = useState<number>(-1);
  const cancelRef = useRef(false);

  useEffect(() => {
    return () => {
      cancelRef.current = true;
      audioEngine.suspendBgm(false);
      audioEngine.stopSpeech();
    };
  }, []);

  const stopSong = () => {
    cancelRef.current = true;
    audioEngine.suspendBgm(false);
    audioEngine.stopSpeech();
    setPlayingLine(-1);
  };

  const playSong = (unit: CurriculumUnit) => {
    stopSong();
    setSelectedUnit(unit);
    cancelRef.current = false;
    audioEngine.suspendBgm(true);

    const run = (idx: number) => {
      if (cancelRef.current) return;
      if (idx >= unit.chant.length) {
        setPlayingLine(-1);
        audioEngine.suspendBgm(false);
        audioEngine.playSuccess();
        return;
      }
      setPlayingLine(idx);
      audioEngine.playDrumBeat(idx % 2 === 0);
      audioEngine.speak(unit.chant[idx], {
        rate: 0.9,
        pitch: 1.18,
        onEnd: () => {
          if (!cancelRef.current) {
            setTimeout(() => run(idx + 1), 300);
          }
        },
      });
    };
    run(0);
  };

  return (
    <div
      className="flex h-full w-full flex-col justify-between bg-gradient-to-b from-[#FFF3E0] via-[#FAF6EE] to-[#FCE4EC] px-6 pb-5"
      style={{ paddingTop: 'max(28px, calc(env(safe-area-inset-top) + 10px))' }}
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            stopSong();
            onBack();
          }}
          className="jelly-btn flex h-14 w-14 items-center justify-center rounded-full border-4 border-white bg-white text-[#3E3A35] shadow-md"
        >
          <ArrowLeft className="h-7 w-7" />
        </button>

        <div className="flex items-center gap-2 rounded-full border-4 border-white bg-white/95 px-6 py-2 text-2xl font-black text-[#3E3A35] shadow-md">
          <Music className="h-6 w-6 text-[#FF8A65]" />
          <span>Song & Chant Box</span>
        </div>

        <div className="w-14" />
      </div>

      {/* Main Player + Song List */}
      <div className="my-4 flex flex-1 gap-6 overflow-hidden">
        {/* Left: Active Stage */}
        <div
          className="flex flex-1 flex-col items-center justify-between rounded-[2.5rem] border-6 border-white p-6 shadow-xl"
          style={{ backgroundColor: selectedUnit.bgColor }}
        >
          <div className="flex items-center gap-3">
            <span className="text-4xl">{selectedUnit.icon}</span>
            <h2 className="text-2xl font-black text-[#3E3A35]">{selectedUnit.title}</h2>
          </div>

          <div className="flex w-full items-center justify-around gap-4">
            <div className="flex flex-col items-center gap-2">
              <SingingBluebird singing={playingLine >= 0} size={115} onClick={() => playSong(selectedUnit)} />
              <PipiMascot mood={playingLine >= 0 ? 'cheering' : 'happy'} size={125} />
            </div>
            <div className="flex flex-1 flex-col gap-2.5">
              {selectedUnit.chant.map((line, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    audioEngine.playDrumBeat(true);
                    audioEngine.speak(line, { rate: 0.9, pitch: 1.18 });
                  }}
                  className={`jelly-btn rounded-2xl px-4 py-3 text-left text-lg font-extrabold transition-all ${
                    playingLine === i
                      ? 'scale-105 bg-[#FFD54F] text-[#3E3A35] shadow-md'
                      : 'bg-white/85 text-[#5C544B]'
                  }`}
                >
                  {playingLine === i ? '🎵 ' : '🎶 '}
                  {line}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-4">
            {playingLine >= 0 ? (
              <button
                type="button"
                onClick={stopSong}
                className="jelly-btn flex h-15 items-center gap-2 rounded-full bg-[#EF5350] px-8 text-xl font-black text-white shadow-lg"
              >
                <Square className="h-6 w-6 fill-current" />
                Stop
              </button>
            ) : (
              <button
                type="button"
                onClick={() => playSong(selectedUnit)}
                className="jelly-btn flex h-15 items-center gap-2 rounded-full bg-[#FF8A65] px-9 text-xl font-black text-white shadow-lg"
              >
                <Play className="h-6 w-6 fill-current" />
                Sing Now!
              </button>
            )}
          </div>
        </div>

        {/* Right: Scrollable 24-Song Playlist */}
        <div className="no-scrollbar flex w-72 flex-col gap-2.5 overflow-y-auto rounded-[2rem] border-4 border-white bg-white/85 p-3 shadow-lg">
          {CURRICULUM_UNITS.map((u) => {
            const active = u.id === selectedUnit.id;
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => playSong(u)}
                className={`jelly-btn flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-all ${
                  active ? 'bg-[#FFD54F] text-[#3E3A35] shadow' : 'bg-[#FAF6EE] text-[#5C544B]'
                }`}
              >
                <span className="text-2xl">{u.icon}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-black">{u.title}</div>
                  <div className="text-xs font-bold opacity-70">Unit {u.unitNumber}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
