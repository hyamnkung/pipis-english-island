import React, { useState, useEffect, useRef } from 'react';
import { Volume2, Sparkles } from 'lucide-react';
import { CurriculumUnit, getApplySentence } from '../../data/curriculum';
import { audioEngine } from '../../engine/audioEngine';
import { ChildSpeechSession } from '../../engine/speechEngine';
import { PipiMascot, PipiMood } from '../PipiMascot';
import { SingingBluebird } from '../SingingBluebird';
import { SceneBackdrop } from '../SceneBackdrop';
import { ParticleBurst, BurstEvent } from '../ParticleBurst';
import { MagicMachineVisual } from '../MagicMachineVisual';
import { MicControl, MicPhase } from '../MicControl';

interface SpeakGameProps {
  unit: CurriculumUnit;
  onWordSpoken: (word: string) => void;
  onComplete: () => void;
}

export const SpeakGame: React.FC<SpeakGameProps> = ({
  unit,
  onWordSpoken,
  onComplete,
}) => {
  const [phase, setPhase] = useState<'magic' | 'rhythm'>('magic');
  const [wordIdx, setWordIdx] = useState(0);
  const [micPhase, setMicPhase] = useState<MicPhase>('waiting');
  const [volume, setVolume] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [machineTriggered, setMachineTriggered] = useState(false);
  const [pipiMood, setPipiMood] = useState<PipiMood>('happy');
  const [rhythmBeats, setRhythmBeats] = useState(0);
  const [bursts, setBursts] = useState<BurstEvent[]>([]);

  const sessionRef = useRef<ChildSpeechSession | null>(null);
  const currentWord = unit.words[wordIdx];
  const listening = micPhase === 'listening';

  const spawnBurst = (x: number, y: number) => {
    const id = Date.now() + Math.random();
    setBursts((prev) => [...prev, { id, x, y }]);
    setTimeout(() => setBursts((prev) => prev.filter((b) => b.id !== id)), 800);
  };

  useEffect(() => {
    if (phase === 'magic' && currentWord) {
      setMachineTriggered(false);
      setAttempts(0);
      setMicPhase('waiting');
      setPipiMood('talking');
      audioEngine.speak(`Magic time! Say "${currentWord.word}"!`, {
        onEnd: () => {
          setPipiMood('happy');
          setMicPhase('ready');
        },
      });
    } else if (phase === 'rhythm') {
      setRhythmBeats(0);
      setPipiMood('cheering');
      audioEngine.speak('Tap the drums three times and chant with me!', {
        onEnd: () => setPipiMood('happy'),
      });
    }

    return () => {
      sessionRef.current?.stop();
      audioEngine.stopSpeech();
    };
  }, [phase, wordIdx, currentWord]);

  const triggerSuccess = () => {
    sessionRef.current?.stop();
    setMachineTriggered(true);
    setMicPhase('waiting');
    setVolume(0);
    setPipiMood('cheering');
    audioEngine.playMagicSparkle();
    spawnBurst(50, 46);
    onWordSpoken(currentWord.word);

    const sentence = getApplySentence(unit, currentWord);
    audioEngine.speak(`Wow! ${currentWord.word}! ${sentence}`, {
      onEnd: () => {
        setTimeout(() => {
          if (wordIdx + 1 >= Math.min(3, unit.words.length)) {
            setPhase('rhythm');
          } else {
            setWordIdx((i) => i + 1);
          }
        }, 650);
      },
    });
  };

  const handleStartListening = () => {
    if (micPhase === 'starting' || micPhase === 'listening' || machineTriggered) return;
    audioEngine.unlock();
    audioEngine.stopSpeech();
    setMicPhase('starting');
    setPipiMood('curious');

    const session = new ChildSpeechSession();
    sessionRef.current = session;
    session.start({
      targetWords: [currentWord.word, ...currentWord.word.split(' ')],
      timeoutMs: 4200,
      onMicReady: () => {
        setMicPhase('listening');
        audioEngine.playMicReadyDing();
      },
      onVolume: (lvl) => setVolume(lvl),
      onResult: (matched, _transcript, heardVoice) => {
        setVolume(0);

        if (matched || attempts >= 1) {
          triggerSuccess();
        } else {
          setAttempts((a) => a + 1);
          setMicPhase('waiting');
          setPipiMood('talking');
          audioEngine.playGentleBoing();
          audioEngine.speak(
            heardVoice
              ? `Nice try! Listen: ${currentWord.word}! Say it one more time!`
              : `Tap the mic and say "${currentWord.word}" loud!`,
            {
              onEnd: () => {
                setPipiMood('happy');
                setMicPhase('ready');
              },
            }
          );
        }
      },
    });
  };

  const handleDrumTap = (drumIndex: number) => {
    if (drumIndex !== rhythmBeats) return;
    audioEngine.unlock();
    const next = rhythmBeats + 1;
    setRhythmBeats(next);
    audioEngine.playDrumBeat(next === 3);
    spawnBurst(28 + drumIndex * 22, 65);
    setPipiMood('cheering');

    const beatWord = unit.words[drumIndex % unit.words.length];
    onWordSpoken(beatWord.word);
    audioEngine.speak(`${beatWord.word}!`, {
      onEnd: () => {
        if (next >= 3) {
          audioEngine.playFanfare();
          setTimeout(() => onComplete(), 650);
        }
      },
    });
  };

  // ==================== PHASE 2: 3 GLOWING LEFT-TO-RIGHT WOODLAND DRUMS ====================
  if (phase === 'rhythm') {
    const drumColors = ['#FF8A65', '#FFD54F', '#4FC3F7'];
    return (
      <div className="relative flex h-full w-full flex-col items-center justify-between overflow-hidden px-6 py-4">
        <SceneBackdrop zone={unit.zone} />
        <ParticleBurst bursts={bursts} />

        {/* Top 3 musical stars */}
        <div className="relative z-10 flex items-center gap-3 pt-1">
          {[1, 2, 3].map((b) => (
            <div
              key={b}
              className={`flex h-12 w-12 items-center justify-center rounded-full border-4 text-2xl transition-all ${
                rhythmBeats >= b
                  ? 'scale-115 border-white bg-[#FFD54F] shadow-lg'
                  : 'border-white/75 bg-white/50'
              }`}
            >
              {rhythmBeats >= b ? '⭐' : '🎵'}
            </div>
          ))}
        </div>

        <div className="relative z-10 flex flex-1 flex-col items-center justify-center gap-8">
          <div className="flex items-end gap-5">
            <SingingBluebird singing={rhythmBeats > 0} size={120} />
            <PipiMascot mood={pipiMood} size={145} />
          </div>

          {/* 3 Sequential Glowing Drums (1 -> 2 -> 3) */}
          <div className="flex items-center gap-8">
            {[0, 1, 2].map((idx) => {
              const isDone = rhythmBeats > idx;
              const isActive = rhythmBeats === idx;
              const word = unit.words[idx % unit.words.length];
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleDrumTap(idx)}
                  style={{ backgroundColor: isDone ? '#81C784' : drumColors[idx] }}
                  className={`jelly-btn relative flex h-40 w-40 flex-col items-center justify-center rounded-full border-8 border-white text-white shadow-2xl transition-all ${
                    isActive
                      ? 'scale-115 animate-wiggle-hint'
                      : isDone
                      ? 'scale-95 opacity-90'
                      : 'opacity-55'
                  }`}
                >
                  <span className="text-6xl">{isDone ? '⭐' : '🥁'}</span>
                  <span className="mt-1 text-2xl">{word.emoji}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="h-6" />
      </div>
    );
  }

  // ==================== PHASE 1: LIVE VOICE-DRIVEN MAGIC MACHINE ====================
  return (
    <div
      className="relative flex h-full w-full flex-col items-center justify-between overflow-hidden px-6 pb-5"
      style={{ paddingTop: 'max(28px, calc(env(safe-area-inset-top) + 10px))' }}
    >
      <SceneBackdrop zone={unit.zone} />
      <ParticleBurst bursts={bursts} />

      {/* Top Clear Goal Banner + Progress */}
      <div className="relative z-10 flex flex-col items-center gap-2">
        <div className="flex items-center gap-3 rounded-full border-4 border-white bg-white/95 px-6 py-1.5 shadow-lg">
          <span className="text-3xl">{currentWord.emoji}</span>
          <span className="text-xl font-black text-[#3E3A35]">
            Say “{currentWord.word}”!
          </span>
          <button
            type="button"
            onClick={() => audioEngine.speak(currentWord.word)}
            className="jelly-btn flex h-9 w-9 items-center justify-center rounded-full bg-[#FFD54F] text-[#3E3A35]"
            aria-label="Replay word"
          >
            <Volume2 className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          {unit.words.slice(0, 3).map((w, i) => (
            <div
              key={w.id}
              className={`flex h-9 w-9 items-center justify-center rounded-full border-3 text-base transition-all ${
                i < wordIdx
                  ? 'border-white bg-[#FFD54F] shadow'
                  : i === wordIdx
                  ? 'scale-115 border-[#FF8A65] bg-white shadow'
                  : 'border-white/75 bg-white/45 opacity-65'
              }`}
            >
              {i < wordIdx ? '⭐' : w.emoji}
            </div>
          ))}
        </div>
      </div>

      {/* Main Living Stage: Pipi + Huge Magic Machine */}
      <div className="relative z-10 flex w-full max-w-4xl flex-1 items-center justify-center gap-12">
        <PipiMascot
          mood={pipiMood}
          size={150}
          holdingEmoji={currentWord.emoji}
          speechText={listening ? `Say "${currentWord.word}"!` : undefined}
          onClick={() => audioEngine.speak(currentWord.word)}
        />

        <MagicMachineVisual
          type={unit.magicMachine}
          itemEmoji={currentWord.emoji}
          itemColor={currentWord.color}
          volume={volume}
          listening={listening}
          triggered={machineTriggered}
        />
      </div>

      {/* Bottom: Unified Crystal-Clear Microphone Control + Friendly Skip/Helper */}
      <div className="relative z-10 flex items-end gap-4 pb-1">
        <MicControl
          phase={micPhase}
          volume={volume}
          readyLabel={`Tap & Say “${currentWord.word}”`}
          listeningLabel={`SPEAK NOW! Say “${currentWord.word}”`}
          disabled={machineTriggered}
          onPress={handleStartListening}
        />

        <button
          type="button"
          onClick={triggerSuccess}
          disabled={machineTriggered}
          className="jelly-btn mb-2 flex h-14 items-center gap-1.5 rounded-full border-4 border-white bg-white/90 px-4 text-sm font-black text-[#7A7267] shadow-lg"
          title="Say together with Pipi"
        >
          <Sparkles className="h-5 w-5 text-[#FFB74D]" />
          <span>With Pipi</span>
        </button>
      </div>
    </div>
  );
};
