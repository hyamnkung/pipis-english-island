import React, { useState, useEffect, useRef } from 'react';
import { Volume2, Headphones } from 'lucide-react';
import { CurriculumUnit, getApplySentence, getWordSyllables } from '../../data/curriculum';
import { LearningEventKind } from '../../store/useAppStore';
import { audioEngine } from '../../engine/audioEngine';
import { ChildSpeechSession, formatMicErrorZh } from '../../engine/speechEngine';
import { PipiMascot, PipiMood } from '../PipiMascot';
import { SingingBluebird } from '../SingingBluebird';
import { SceneBackdrop } from '../SceneBackdrop';
import { ParticleBurst, BurstEvent } from '../ParticleBurst';
import { MagicMachineVisual } from '../MagicMachineVisual';
import { MicControl, MicPhase } from '../MicControl';
import { VocabVisual } from '../VocabVisual';
import { useIdleHint } from '../../hooks/useIdleHint';
import { useSafeAdvance } from '../../hooks/useSafeAdvance';

interface SpeakGameProps {
  unit: CurriculumUnit;
  onLogEvent: (word: string, kind: LearningEventKind) => void;
  onComplete: () => void;
}

export const SpeakGame: React.FC<SpeakGameProps> = ({
  unit,
  onLogEvent,
  onComplete,
}) => {
  const [phase, setPhase] = useState<'magic' | 'rhythm'>('magic');
  const [wordIdx, setWordIdx] = useState(0);
  const [micPhase, setMicPhase] = useState<MicPhase>('waiting');
  const [micError, setMicError] = useState<string | null>(null);
  const [volume, setVolume] = useState(0);
  const [machineTriggered, setMachineTriggered] = useState(false);
  const [pipiMood, setPipiMood] = useState<PipiMood>('happy');
  const [rhythmWordIdx, setRhythmWordIdx] = useState(0);
  const [syllableBeat, setSyllableBeat] = useState(0);
  const [bursts, setBursts] = useState<BurstEvent[]>([]);

  const sessionRef = useRef<ChildSpeechSession | null>(null);
  const { advancingRef, beginAdvance, reset: resetAdvance } = useSafeAdvance();
  const currentWord = unit.words[wordIdx];
  const rhythmWords = unit.words.slice(0, 2);
  const activeRhythmWord = rhythmWords[rhythmWordIdx] || unit.words[0];
  const activeSyllables = getWordSyllables(activeRhythmWord);
  const listening = micPhase === 'listening';
  const showMicHand = useIdleHint(
    phase === 'magic' && micPhase === 'ready' && !machineTriggered,
    `mic-${wordIdx}-${micPhase}`,
    6000
  );
  const showDrumHand = useIdleHint(
    phase === 'rhythm' && syllableBeat < activeSyllables.length,
    `drum-${rhythmWordIdx}-${syllableBeat}`,
    5500
  );

  const spawnBurst = (x: number, y: number) => {
    const id = Date.now() + Math.random();
    setBursts((prev) => [...prev, { id, x, y }]);
    setTimeout(() => setBursts((prev) => prev.filter((b) => b.id !== id)), 800);
  };

  useEffect(() => {
    resetAdvance();
    if (phase === 'magic' && currentWord) {
      setMachineTriggered(false);
      setMicError(null);
      setMicPhase('waiting');
      setPipiMood('talking');
      audioEngine.speak(`Magic time! Say "${currentWord.word}"!`, {
        onEnd: () => {
          setPipiMood('happy');
          setMicPhase('ready');
        },
      });
    } else if (phase === 'rhythm') {
      setRhythmWordIdx(0);
      setSyllableBeat(0);
      setPipiMood('cheering');
      audioEngine.suspendBgm(true);
      audioEngine.speak('Tap the drums and clap the rhythm with me!', {
        onEnd: () => setPipiMood('happy'),
      });
    }

    return () => {
      resetAdvance();
      sessionRef.current?.stop();
      audioEngine.suspendBgm(false);
      audioEngine.stopSpeech();
    };
  }, [phase, wordIdx, currentWord, resetAdvance]);

  const advanceWord = (evidence: 'voice_recognized' | 'voice_attempt' | 'heard') => {
    if (advancingRef.current) return;
    sessionRef.current?.stop();
    setMachineTriggered(true);
    setMicPhase('waiting');
    setMicError(null);
    setVolume(0);
    setPipiMood('cheering');
    audioEngine.playMagicSparkle();
    spawnBurst(50, 46);
    onLogEvent(currentWord.word, evidence);

    const sentence = getApplySentence(unit, currentWord);
    const { onSpeechEnd } = beginAdvance(
      () => {
        if (wordIdx + 1 >= Math.min(3, unit.words.length)) {
          setPhase('rhythm');
        } else {
          setWordIdx((i) => i + 1);
        }
      },
      { delayAfterSpeechMs: 650, failsafeMs: 7000 }
    );
    audioEngine.speak(`Wow! ${currentWord.word}! ${sentence}`, {
      onEnd: onSpeechEnd,
    });
  };

  const handleStartListening = () => {
    if (micPhase === 'starting' || micPhase === 'listening' || machineTriggered) return;
    audioEngine.unlock();
    audioEngine.stopSpeech();
    setMicError(null);
    setMicPhase('starting');
    setPipiMood('curious');

    const session = new ChildSpeechSession();
    sessionRef.current = session;
    session.start({
      targetWords: [currentWord.word, ...currentWord.word.split(' ')],
      timeoutMs: 4200,
      onMicReady: () => {
        // Ding already played cleanly before capture started inside ChildSpeechSession!
        setMicPhase('listening');
      },
      onInterrupted: () => {
        setVolume(0);
        setMicPhase('ready');
        setPipiMood('happy');
      },
      onMicError: (reason) => {
        setVolume(0);
        setMicPhase('error');
        setPipiMood('happy');
        setMicError(formatMicErrorZh(reason, '点击「先听示范继续」'));
      },
      onVolume: (lvl) => setVolume(lvl),
      onResult: (matched, _transcript, heardVoice, usedAsr) => {
        setVolume(0);

        // HONEST EVALUATION: NEVER fake a pass on total silence!
        if (matched) {
          advanceWord('voice_recognized');
        } else if (heardVoice && !usedAsr) {
          // Offline / no-ASR browser: genuine voice energy was heard -> honestly log as voice_attempt
          advanceWord('voice_attempt');
        } else if (heardVoice) {
          // Child genuinely spoke and tried -> warmly encourage & log honestly as voice_attempt
          advanceWord('voice_attempt');
        } else {
          // Total silence -> gentle encouragement to try again OR listen along (never fake-pass!)
          setMicPhase('waiting');
          setPipiMood('talking');
          audioEngine.playGentleBoing();
          audioEngine.speak(`Tap the mic and say "${currentWord.word}" loud!`, {
            onEnd: () => {
              setPipiMood('happy');
              setMicPhase('ready');
            },
          });
        }
      },
    });
  };

  const handleDrumTap = (drumIndex: number) => {
    if (drumIndex !== syllableBeat || advancingRef.current) return;
    audioEngine.unlock();
    const nextBeat = syllableBeat + 1;
    setSyllableBeat(nextBeat);
    const isLastSyllable = nextBeat >= activeSyllables.length;
    audioEngine.playDrumBeat(isLastSyllable);
    spawnBurst(30 + drumIndex * 20, 62);
    setPipiMood('cheering');

    if (isLastSyllable) {
      // Log truthfully as rhythm_clap (NOT speakCount!)
      onLogEvent(activeRhythmWord.word, 'rhythm_clap');
      const { onSpeechEnd } = beginAdvance(
        () => {
          if (rhythmWordIdx + 1 >= rhythmWords.length) {
            audioEngine.suspendBgm(false);
            audioEngine.playFanfare();
            onComplete();
          } else {
            setRhythmWordIdx((i) => i + 1);
            setSyllableBeat(0);
          }
        },
        { delayAfterSpeechMs: 550, failsafeMs: 6500 }
      );
      audioEngine.speak(`${activeRhythmWord.word}!`, {
        onEnd: onSpeechEnd,
      });
    }
  };

  // ==================== PHASE 2: REAL ENGLISH SYLLABLE-CLAP DRUMS ====================
  if (phase === 'rhythm') {
    const drumColors = ['#FF8A65', '#FFD54F', '#4FC3F7', '#81C784'];
    return (
      <div
        className="relative flex h-full w-full flex-col items-center justify-between overflow-hidden px-6 pb-5"
        style={{ paddingTop: 'max(28px, calc(env(safe-area-inset-top) + 10px))' }}
      >
        <SceneBackdrop zone={unit.zone} />
        <ParticleBurst bursts={bursts} />

        {/* Top Syllable Word Banner */}
        <div className="relative z-10 flex items-center gap-3 rounded-full border-4 border-white bg-white/95 px-6 py-1.5 shadow-lg">
          <VocabVisual item={activeRhythmWord} className="text-3xl" />
          <span className="text-xl font-black text-[#3E3A35]">
            {activeSyllables.join(' · ')}
          </span>
          <button
            type="button"
            disabled={syllableBeat >= activeSyllables.length}
            onClick={() => {
              if (advancingRef.current || syllableBeat >= activeSyllables.length) return;
              audioEngine.speak(activeRhythmWord.word);
            }}
            className="jelly-btn flex h-9 w-9 items-center justify-center rounded-full bg-[#FFD54F] text-[#3E3A35] disabled:opacity-50"
            aria-label="Replay rhythm word"
          >
            <Volume2 className="h-5 w-5" />
          </button>
        </div>

        <div className="relative z-10 flex flex-1 flex-col items-center justify-center gap-8">
          <div className="flex items-end gap-5">
            <SingingBluebird singing={syllableBeat > 0} size={115} />
            <PipiMascot mood={pipiMood} size={140} />
          </div>

          {/* Exact Number of Glowing Drums Matching Word Syllables! */}
          <div className="flex items-center gap-7">
            {activeSyllables.map((syl, idx) => {
              const isDone = syllableBeat > idx;
              const isActive = syllableBeat === idx;
              return (
                <button
                  key={`${activeRhythmWord.id}-${idx}`}
                  type="button"
                  onClick={() => handleDrumTap(idx)}
                  style={{ backgroundColor: isDone ? '#81C784' : drumColors[idx % drumColors.length] }}
                  className={`jelly-btn relative flex h-38 w-38 flex-col items-center justify-center rounded-full border-8 border-white text-white shadow-2xl transition-all ${
                    isActive
                      ? 'scale-115 animate-wiggle-hint'
                      : isDone
                      ? 'scale-95 opacity-90'
                      : 'opacity-55'
                  }`}
                >
                  <span className="text-5xl">{isDone ? '⭐' : '🥁'}</span>
                  <span className="mt-1 text-2xl font-black drop-shadow">{syl}</span>
                  {isActive && showDrumHand && (
                    <span className="pointer-events-none absolute -right-4 -bottom-4 z-20 text-5xl animate-bounce">
                      👆
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="h-4" />
      </div>
    );
  }

  // ==================== PHASE 1: VOLUNTARY MAGIC VOICE MACHINE ====================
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
          <VocabVisual item={currentWord} className="text-3xl" />
          <span className="text-xl font-black text-[#3E3A35]">
            Say “{currentWord.word}”!
          </span>
          <button
            type="button"
            disabled={machineTriggered}
            onClick={() => {
              if (machineTriggered || advancingRef.current) return;
              audioEngine.speak(currentWord.word);
            }}
            className="jelly-btn flex h-9 w-9 items-center justify-center rounded-full bg-[#FFD54F] text-[#3E3A35] disabled:opacity-50"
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
              {i < wordIdx ? '⭐' : <VocabVisual item={w} className="text-lg" />}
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
          onClick={() => {
            if (machineTriggered || advancingRef.current) return;
            audioEngine.speak(currentWord.word);
          }}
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

      {/* Bottom: Honest MicControl + Dignified Voluntary "Listen & Continue" Option */}
      <div className="relative z-10 flex items-end gap-4 pb-1">
        <div className="relative">
          <MicControl
            phase={micPhase}
            volume={volume}
            errorMessage={micError}
            readyLabel={`点话筒说 “${currentWord.word}”`}
            listeningLabel={`请开口说 “${currentWord.word}”`}
            disabled={machineTriggered}
            onPress={handleStartListening}
          />
          {showMicHand && (
            <span className="pointer-events-none absolute -right-3 -bottom-2 z-20 text-5xl animate-bounce">
              👆
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => advanceWord('heard')}
          disabled={machineTriggered}
          className="jelly-btn mb-2 flex h-14 items-center gap-1.5 rounded-full border-4 border-white bg-white/95 px-5 text-sm font-black text-[#5C544B] shadow-lg"
          title="害羞或不开麦时，只听示范继续"
        >
          <Headphones className="h-5 w-5 text-[#4FC3F7]" />
          <span>先听示范继续</span>
        </button>
      </div>
    </div>
  );
};
