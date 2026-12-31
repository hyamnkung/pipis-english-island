import React, { useState, useEffect, useRef } from 'react';
import { Play, Check, Volume2, ArrowRight } from 'lucide-react';
import { CurriculumUnit, VocabItem, getApplySentence } from '../../data/curriculum';
import { audioEngine } from '../../engine/audioEngine';
import { VoiceRecorder } from '../../engine/speechEngine';
import { PipiMascot } from '../PipiMascot';
import { HungryBear } from '../HungryBear';
import { SceneBackdrop } from '../SceneBackdrop';
import { ParticleBurst, BurstEvent } from '../ParticleBurst';
import { MicControl, MicPhase } from '../MicControl';

interface ApplyGameProps {
  unit: CurriculumUnit;
  onWordSpoken: (word: string) => void;
  onSaveRecording: (data: {
    unitId: string;
    unitTitle: string;
    sentence: string;
    emoji: string;
    audioDataUrl: string | null;
  }) => void;
  onComplete: () => void;
}

interface PlacedSceneItem {
  uid: string;
  item: VocabItem;
  x: number; // % 12..88
  y: number; // % 22..78
}

// Template 6 (Free-Drag Build-a-Scene) + Template 8 (2-Panel Comic Mini Dubbing Theater)
export const ApplyGame: React.FC<ApplyGameProps> = ({
  unit,
  onWordSpoken,
  onSaveRecording,
  onComplete,
}) => {
  const [phase, setPhase] = useState<'scene' | 'comic'>('scene');
  const [placed, setPlaced] = useState<PlacedSceneItem[]>([
    { uid: 'init-0', item: unit.words[0], x: 50, y: 54 },
  ]);
  const [draggingUid, setDraggingUid] = useState<string | null>(null);
  const [micPhase, setMicPhase] = useState<MicPhase>('waiting');
  const [volume, setVolume] = useState(0);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [hasRecorded, setHasRecorded] = useState(false);
  const [activeComicPanel, setActiveComicPanel] = useState<0 | 1 | 2>(0);
  const [bursts, setBursts] = useState<BurstEvent[]>([]);
  const isRecording = micPhase === 'listening';

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const recorderRef = useRef<VoiceRecorder | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  const primaryWord = placed[placed.length - 1]?.item || unit.words[0];
  const dubbingSentence = getApplySentence(unit, primaryWord);
  const panel1Question = unit.comicQuestion;

  const [isPlayingComic, setIsPlayingComic] = useState(false);

  const spawnBurst = (x: number, y: number) => {
    const id = Date.now() + Math.random();
    setBursts((prev) => [...prev, { id, x, y }]);
    setTimeout(() => setBursts((prev) => prev.filter((b) => b.id !== id)), 800);
  };

  useEffect(() => {
    if (phase === 'scene') {
      audioEngine.speak(`Make your postcard! Tap items and record your voice: ${dubbingSentence}`);
    } else {
      setActiveComicPanel(1);
      setMicPhase('waiting');
      audioEngine.speak(panel1Question, {
        onEnd: () => {
          setActiveComicPanel(2);
          setMicPhase('ready');
        },
      });
    }
    return () => {
      audioEngine.stopSpeech();
      recorderRef.current?.stop();
    };
  }, [phase, unit, panel1Question]);

  const handleAddItem = (item: VocabItem) => {
    audioEngine.unlock();
    audioEngine.playPop();
    const x = 22 + ((placed.length * 19) % 58);
    const y = 34 + ((placed.length * 17) % 36);
    spawnBurst(45, 45);
    audioEngine.speak(getApplySentence(unit, item));
    setPlaced((prev) => [...prev.slice(-5), { uid: `p-${Date.now()}`, item, x, y }]);
  };

  const handleDragMove = (e: React.PointerEvent) => {
    if (!draggingUid || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = Math.max(10, Math.min(90, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(18, Math.min(82, ((e.clientY - rect.top) / rect.height) * 100));
    setPlaced((prev) => prev.map((p) => (p.uid === draggingUid ? { ...p, x, y } : p)));
  };

  const playFullComic = (url: string | null) => {
    setIsPlayingComic(true);
    setActiveComicPanel(1);
    audioEngine.speak(panel1Question, {
      onEnd: () => {
        setActiveComicPanel(2);
        const finishPlay = () => {
          setActiveComicPanel(0);
          setIsPlayingComic(false);
        };
        if (url) {
          if (!audioPlayerRef.current) audioPlayerRef.current = new Audio();
          audioPlayerRef.current.src = url;
          audioPlayerRef.current.onended = finishPlay;
          audioPlayerRef.current.play().catch(() => {
            audioEngine.speak(dubbingSentence, { onEnd: finishPlay });
          });
        } else {
          audioEngine.speak(dubbingSentence, { onEnd: finishPlay });
        }
      },
    });
  };

  const handleStartRecord = async () => {
    audioEngine.unlock();
    audioEngine.stopSpeech();
    setMicPhase('starting');
    setActiveComicPanel(2);
    const rec = new VoiceRecorder();
    recorderRef.current = rec;
    const ok = await rec.start((lvl) => setVolume(lvl));
    if (ok) {
      setMicPhase('listening');
      audioEngine.playMicReadyDing();
    } else {
      setMicPhase('listening');
      audioEngine.playMicReadyDing();
      setTimeout(() => {
        setMicPhase('ready');
        setVolume(0);
        setHasRecorded(true);
        audioEngine.playMagicSparkle();
        spawnBurst(68, 48);
        onWordSpoken(primaryWord.word);
        onSaveRecording({
          unitId: unit.id,
          unitTitle: unit.title,
          sentence: dubbingSentence,
          emoji: primaryWord.emoji,
          audioDataUrl: null,
        });
        playFullComic(null);
      }, 1700);
    }
  };

  const handleStopRecord = async () => {
    if (!recorderRef.current) return;
    audioEngine.playMicStopChime();
    const dataUrl = await recorderRef.current.stop();
    setMicPhase('ready');
    setVolume(0);
    setRecordedUrl(dataUrl);
    setHasRecorded(true);
    audioEngine.playMagicSparkle();
    spawnBurst(68, 48);
    onWordSpoken(primaryWord.word);
    onSaveRecording({
      unitId: unit.id,
      unitTitle: unit.title,
      sentence: dubbingSentence,
      emoji: primaryWord.emoji,
      audioDataUrl: dataUrl,
    });
    setTimeout(() => playFullComic(dataUrl), 400);
  };

  // ==================== PHASE 2: 2-PANEL COMIC MINI DUBBING THEATER ====================
  if (phase === 'comic') {
    return (
      <div className="relative flex h-full w-full flex-col justify-between overflow-hidden px-6 py-4">
        <SceneBackdrop zone={unit.zone} />
        <ParticleBurst bursts={bursts} />

        {/* Clear Top Step Banner */}
        <div className="relative z-10 flex justify-center pt-1">
          <div className="flex items-center gap-2.5 rounded-full border-4 border-white bg-white/95 px-6 py-2 text-lg font-black text-[#3E3A35] shadow-lg">
            <span>
              {isPlayingComic
                ? '🎬'
                : isRecording
                ? '🎙️'
                : activeComicPanel === 1
                ? '🐻'
                : hasRecorded
                ? '⭐'
                : '👉'}
            </span>
            <span>
              {isPlayingComic
                ? 'Playing Your 2-Panel Cartoon!'
                : isRecording
                ? `Say: “${dubbingSentence}”`
                : activeComicPanel === 1
                ? 'Step 1: Listen to Bear!'
                : hasRecorded
                ? 'Awesome! Replay or Finish!'
                : `Step 2: Your Turn! Reply “${dubbingSentence}”`}
            </span>
          </div>
        </div>

        {/* 2-Panel Animated Comic Strip */}
        <div className="relative z-10 flex w-full max-w-5xl flex-1 items-center justify-center gap-6 self-center">
          {/* Panel 1: Bear asks a unit-matched question */}
          <button
            type="button"
            onClick={() => {
              setActiveComicPanel(1);
              audioEngine.speak(panel1Question, { onEnd: () => setActiveComicPanel(2) });
            }}
            className={`jelly-btn relative flex h-72 w-96 flex-col items-center justify-between rounded-[2.8rem] border-8 bg-white/95 p-5 shadow-2xl transition-all ${
              activeComicPanel === 1
                ? 'scale-105 border-[#FFD54F] ring-6 ring-[#FFD54F]/50'
                : 'border-white opacity-90'
            }`}
          >
            <span className="absolute top-4 left-5 flex h-9 w-9 items-center justify-center rounded-full bg-[#4FC3F7] text-lg font-black text-white">
              1
            </span>
            <div className="flex items-center gap-2 rounded-full bg-[#FFF3E0] px-5 py-1.5 text-xl font-black text-[#3E3A35]">
              <Volume2 className="h-5 w-5 text-[#FF8A65]" />
              <span>“{panel1Question}”</span>
            </div>
            <div className="-mt-4 scale-75">
              <HungryBear state={activeComicPanel === 1 ? 'eager' : 'idle'} />
            </div>
          </button>

          <div className="hidden text-4xl font-black text-white drop-shadow md:block">➜</div>

          {/* Panel 2: Child's Dubbing Reply */}
          <div
            className={`relative flex h-72 w-96 flex-col items-center justify-between rounded-[2.8rem] border-8 bg-gradient-to-b from-[#FFFDF7] to-[#E8F5E9] p-5 shadow-2xl transition-all ${
              activeComicPanel === 2 || isRecording
                ? 'scale-105 border-[#F06292] ring-6 ring-[#F06292]/45'
                : 'border-white'
            }`}
          >
            <span className="absolute top-4 left-5 flex h-9 w-9 items-center justify-center rounded-full bg-[#F06292] text-lg font-black text-white">
              2
            </span>
            {!hasRecorded && !isRecording && (
              <span className="absolute -top-4 right-5 rounded-full bg-[#F06292] px-3.5 py-1 text-xs font-black text-white shadow animate-bounce">
                Your Turn! 🎤
              </span>
            )}

            <button
              type="button"
              onClick={() => audioEngine.speak(dubbingSentence)}
              className="jelly-btn flex items-center gap-2 rounded-full bg-white px-5 py-1.5 text-xl font-black text-[#3E3A35] shadow"
            >
              <Volume2 className="h-5 w-5 text-[#FF8A65]" />
              <span>“{dubbingSentence}”</span>
            </button>

            <div className="flex items-center gap-3">
              <PipiMascot mood={isRecording ? 'curious' : hasRecorded ? 'cheering' : 'happy'} size={125} />
              <span className="text-7xl drop-shadow">{primaryWord.emoji}</span>
            </div>

            <div className="h-2" />
          </div>
        </div>

        {/* Bottom Clear Step-by-Step Controls with Unified MicControl */}
        <div className="relative z-10 flex items-end justify-center gap-5 pb-2">
          <MicControl
            phase={isPlayingComic ? 'waiting' : micPhase}
            volume={volume}
            stopMode
            accentColor="#F06292"
            readyLabel={hasRecorded ? 'Record Again' : 'Tap to Record Reply'}
            listeningLabel={`RECORDING! Say “${dubbingSentence}”`}
            disabled={isPlayingComic}
            onPress={() => (isRecording ? handleStopRecord() : handleStartRecord())}
          />

          {hasRecorded && !isRecording && !isPlayingComic && (
            <>
              <button
                type="button"
                onClick={() => playFullComic(recordedUrl)}
                className="jelly-btn mb-1 flex h-18 items-center gap-2 rounded-full border-6 border-white bg-[#4FC3F7] px-6 text-xl font-black text-white shadow-2xl"
              >
                <Play className="h-7 w-7 fill-current" />
                <span>Play Cartoon</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  audioEngine.playFanfare();
                  onComplete();
                }}
                className="jelly-btn mb-1 flex h-18 items-center gap-2 rounded-full border-6 border-white bg-[#66BB6A] px-7 text-xl font-black text-white shadow-2xl animate-breathe"
              >
                <Check className="h-8 w-8 stroke-[3.5]" />
                <span>Finish!</span>
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  // ==================== PHASE 1: FREE-DRAG BUILD-A-SCENE CANVAS ====================
  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden px-6 py-4">
      <SceneBackdrop zone={unit.zone} />
      <ParticleBurst bursts={bursts} />

      <div className="h-4" />

      <div className="relative z-10 flex w-full max-w-5xl flex-1 flex-col items-center justify-center gap-4 self-center">
        {/* Free-Drag Picnic / Scene Canvas */}
        <div
          ref={canvasRef}
          onPointerMove={handleDragMove}
          onPointerUp={() => setDraggingUid(null)}
          onPointerLeave={() => setDraggingUid(null)}
          style={{ touchAction: 'none' }}
          className="relative h-76 w-full max-w-3xl overflow-hidden rounded-[3rem] border-8 border-white bg-gradient-to-b from-[#E1F5FE]/90 via-[#FFFDF7]/90 to-[#DCEDC8]/95 shadow-2xl"
        >
          {/* Checkered Picnic Blanket Decor */}
          <div className="pointer-events-none absolute right-14 bottom-4 left-14 h-24 rounded-full bg-[#FFAB91]/45 border-4 border-dashed border-white" />

          {placed.map((p) => (
            <div
              key={p.uid}
              onPointerDown={(e) => {
                (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                setDraggingUid(p.uid);
                audioEngine.playPop();
                audioEngine.speak(p.item.word);
              }}
              style={{ left: `${p.x}%`, top: `${p.y}%`, touchAction: 'none' }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-grab text-7xl drop-shadow-lg transition-transform active:cursor-grabbing ${
                draggingUid === p.uid ? 'z-30 scale-125' : 'z-10'
              }`}
            >
              {p.item.emoji}
            </div>
          ))}
        </div>

        {/* Bottom Wooden Sticker Tray + Next Arrow to 2-Panel Comic Dubbing */}
        <div className="flex items-center gap-5">
          <div className="flex items-center gap-4 rounded-full border-4 border-white bg-[#FFF3E0]/95 px-6 py-2.5 shadow-xl">
            {unit.words.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleAddItem(item)}
                className="jelly-btn flex h-18 w-18 items-center justify-center rounded-full border-4 border-white bg-white text-4xl shadow"
              >
                {item.emoji}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              audioEngine.playSuccess();
              setPhase('comic');
            }}
            className="jelly-btn flex h-20 w-28 items-center justify-center rounded-full border-6 border-white bg-[#66BB6A] text-white shadow-2xl animate-breathe"
            aria-label="Go to 2-Panel Comic Dubbing"
          >
            <ArrowRight className="h-11 w-11 stroke-[3]" />
          </button>
        </div>
      </div>

      <div className="h-3" />
    </div>
  );
};
