import React, { useState, useEffect, useRef } from 'react';
import { Play, Check, Volume2, ArrowRight } from 'lucide-react';
import {
  CurriculumUnit,
  VocabItem,
  getApplySentence,
  getComicReplySentence,
} from '../../data/curriculum';
import { LearningEventKind, SceneItemSnapshot } from '../../store/useAppStore';
import { audioEngine } from '../../engine/audioEngine';
import { VoiceRecorder, formatMicErrorZh } from '../../engine/speechEngine';
import { saveRecordingBlob } from '../../engine/mediaDb';
import { PipiMascot } from '../PipiMascot';
import { HungryBear } from '../HungryBear';
import { SceneBackdrop } from '../SceneBackdrop';
import { ParticleBurst, BurstEvent } from '../ParticleBurst';
import { MicControl, MicPhase } from '../MicControl';
import { VocabVisual } from '../VocabVisual';
import { useIdleHint } from '../../hooks/useIdleHint';

interface ApplyGameProps {
  unit: CurriculumUnit;
  onLogEvent: (word: string, kind: LearningEventKind) => void;
  onSaveRecording: (data: {
    unitId: string;
    unitTitle: string;
    panel1Question: string;
    sentence: string;
    emoji: string;
    hasAudio: boolean;
    audioBlobKey?: string;
    sceneItems: SceneItemSnapshot[];
  }) => void;
  onComplete: () => void;
}

interface PlacedSceneItem {
  uid: string;
  item: VocabItem;
  x: number;
  y: number;
}

// Template 6 (Free-Drag Build-a-Scene) + Template 8 (2-Panel Comic Mini Dubbing Theater)
// Strictly truthful: NEVER fakes a recording if mic fails; stores real Blob in IndexedDB + full scene layout!
export const ApplyGame: React.FC<ApplyGameProps> = ({
  unit,
  onLogEvent,
  onSaveRecording,
  onComplete,
}) => {
  const [phase, setPhase] = useState<'scene' | 'comic'>('scene');
  const [placed, setPlaced] = useState<PlacedSceneItem[]>([
    { uid: 'init-0', item: unit.words[0], x: 50, y: 54 },
  ]);
  const [draggingUid, setDraggingUid] = useState<string | null>(null);
  const [micPhase, setMicPhase] = useState<MicPhase>('waiting');
  const [micError, setMicError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [volume, setVolume] = useState(0);
  const [recordedObjectUrl, setRecordedObjectUrl] = useState<string | null>(null);
  const [hasRecorded, setHasRecorded] = useState(false);
  const [savedArtifact, setSavedArtifact] = useState(false);
  const [socialTurn2, setSocialTurn2] = useState<'idle' | 'asking' | 'done'>('idle');
  const [activeComicPanel, setActiveComicPanel] = useState<0 | 1 | 2>(0);
  const [bursts, setBursts] = useState<BurstEvent[]>([]);
  const isRecording = micPhase === 'listening';

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const recorderRef = useRef<VoiceRecorder | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  const primaryWord = placed[placed.length - 1]?.item || unit.words[0];
  const dubbingSentence = getComicReplySentence(unit, primaryWord);
  const panel1Question = unit.comicQuestion;
  const panel1Speaker = unit.comicSpeaker || 'bear';

  const [isPlayingComic, setIsPlayingComic] = useState(false);
  const showSceneNextHand = useIdleHint(phase === 'scene', `scene-${placed.length}`, 6500);
  const showComicActionHand = useIdleHint(
    phase === 'comic' && micPhase === 'ready' && !isPlayingComic && !hasRecorded && socialTurn2 === 'idle',
    `comic-${phase}-${micPhase}`,
    6500
  );

  const spawnBurst = (x: number, y: number) => {
    const id = Date.now() + Math.random();
    setBursts((prev) => [...prev, { id, x, y }]);
    setTimeout(() => setBursts((prev) => prev.filter((b) => b.id !== id)), 800);
  };

  useEffect(() => {
    return () => {
      if (recordedObjectUrl) URL.revokeObjectURL(recordedObjectUrl);
    };
  }, [recordedObjectUrl]);

  useEffect(() => {
    if (phase === 'scene') {
      audioEngine.speak(`Make your postcard! Tap items and record your voice: ${dubbingSentence}`);
    } else {
      setActiveComicPanel(1);
      setMicError(null);
      setSaveError(null);
      setMicPhase('waiting');
      audioEngine.speak(panel1Question, {
        speaker: panel1Speaker,
        onEnd: () => {
          setActiveComicPanel(2);
          setMicPhase('ready');
        },
      });
    }
    return () => {
      audioEngine.stopSpeech();
      recorderRef.current?.cancel();
    };
  }, [phase, unit, panel1Question]);

  const toSceneSnapshot = (): SceneItemSnapshot[] =>
    placed.map((p) => ({
      id: p.item.id,
      emoji: p.item.emoji,
      word: p.item.word,
      x: Math.round(p.x),
      y: Math.round(p.y),
    }));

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

  const playFullComic = (objectUrl: string | null) => {
    setIsPlayingComic(true);
    setActiveComicPanel(1);
    audioEngine.speak(panel1Question, {
      speaker: panel1Speaker,
      onEnd: () => {
        setActiveComicPanel(2);
        const finishPlay = () => {
          setActiveComicPanel(0);
          setIsPlayingComic(false);
        };
        if (objectUrl) {
          if (!audioPlayerRef.current) audioPlayerRef.current = new Audio();
          audioPlayerRef.current.src = objectUrl;
          audioPlayerRef.current.onended = finishPlay;
          audioPlayerRef.current.onerror = finishPlay;
          audioPlayerRef.current.play().catch(finishPlay);
        } else {
          // Clearly demo playback only when no real recording exists
          audioEngine.speak(dubbingSentence, { onEnd: finishPlay });
        }
      },
    });
  };

  const handleStartRecord = async () => {
    audioEngine.unlock();
    audioEngine.stopSpeech();
    setMicError(null);
    setSaveError(null);
    setMicPhase('starting');
    setActiveComicPanel(2);

    const rec = new VoiceRecorder();
    recorderRef.current = rec;
    const result = await rec.start(
      (lvl) => setVolume(lvl),
      () => {
        // Released cleanly when iPad went to background
        setMicPhase('ready');
        setVolume(0);
      }
    );

    if (result.ok) {
      // Ready-ding already finished before mediaRecorder.start() inside VoiceRecorder!
      setMicPhase('listening');
    } else {
      setMicPhase('error');
      setVolume(0);
      setMicError(
        formatMicErrorZh(result.reason || 'denied', '直接点「不录音直接完成」保存场景作品')
      );
    }
  };

  const handleStopRecord = async () => {
    if (!recorderRef.current) return;
    // Stop & finalize recording FIRST before playing stop-chime so the chime NEVER bleeds into the file!
    const { blob, hadVoice } = await recorderRef.current.stopResult();
    audioEngine.playMicStopChime();
    setMicPhase('ready');
    setVolume(0);

    if (!blob || !hadVoice) {
      setMicPhase('error');
      setMicError(
        '刚才没有检测到清晰人声（可能是设备静音或尚未开口），请靠近话筒再试一次，或直接点「不录音直接完成」。'
      );
      return;
    }

    const blobKey = `rec-${unit.id}-${Date.now()}`;
    try {
      await saveRecordingBlob(blobKey, blob);
    } catch {
      setSaveError('原声保存到设备存储失败，请检查可用空间。');
      return;
    }

    if (recordedObjectUrl) URL.revokeObjectURL(recordedObjectUrl);
    const objUrl = URL.createObjectURL(blob);
    setRecordedObjectUrl(objUrl);
    setHasRecorded(true);
    setSavedArtifact(true);
    audioEngine.playMagicSparkle();
    spawnBurst(68, 48);

    onLogEvent(primaryWord.word, 'recording_saved');
    onLogEvent(primaryWord.word, 'turn_taken');
    if (/I like|I want|Here is|Put on/i.test(dubbingSentence)) {
      onLogEvent(primaryWord.word, 'chunk_understood');
    }
    onSaveRecording({
      unitId: unit.id,
      unitTitle: unit.title,
      panel1Question,
      sentence: dubbingSentence,
      emoji: primaryWord.emoji,
      hasAudio: true,
      audioBlobKey: blobKey,
      sceneItems: toSceneSnapshot(),
    });

    setTimeout(() => playFullComic(objUrl), 400);
  };

  const handleTriggerTurn2OrFinish = () => {
    // Log turn-taking & social chunk evidence honestly
    onLogEvent(primaryWord.word, 'turn_taken');
    if (/I like|I want|Here is|Put on/i.test(dubbingSentence)) {
      onLogEvent(primaryWord.word, 'chunk_understood');
    }

    // Save visual postcard if child completed without recording audio
    if (!savedArtifact) {
      onSaveRecording({
        unitId: unit.id,
        unitTitle: unit.title,
        panel1Question,
        sentence: dubbingSentence,
        emoji: primaryWord.emoji,
        hasAudio: false,
        sceneItems: toSceneSnapshot(),
      });
      setSavedArtifact(true);
    }

    // Stage 4 (L4 Role Play & Output): add Turn 2 cross-unit social chunk ("Here you are!" -> "Thank you!")
    if (unit.stage === 4 && socialTurn2 === 'idle') {
      setSocialTurn2('asking');
      setActiveComicPanel(1);
      audioEngine.speak('Here you are!', {
        speaker: panel1Speaker,
        onEnd: () => setActiveComicPanel(2),
      });
      return;
    }

    audioEngine.playFanfare();
    onComplete();
  };

  const handleRespondThankYou = () => {
    setSocialTurn2('done');
    audioEngine.playMagicSparkle();
    spawnBurst(66, 52);
    onLogEvent('thank you', 'chunk_understood');
    onLogEvent('thank you', 'turn_taken');
    audioEngine.speak('Thank you!', {
      onEnd: () => {
        audioEngine.playFanfare();
        setTimeout(() => onComplete(), 550);
      },
    });
  };

  // ==================== PHASE 2: 2-PANEL COMIC MINI DUBBING THEATER ====================
  if (phase === 'comic') {
    return (
      <div
        className="relative flex h-full w-full flex-col justify-between overflow-hidden px-6 pb-5"
        style={{ paddingTop: 'max(28px, calc(env(safe-area-inset-top) + 10px))' }}
      >
        <SceneBackdrop zone={unit.zone} />
        <ParticleBurst bursts={bursts} />

        {/* Clear Top Step Banner */}
        <div className="relative z-10 flex flex-col items-center gap-2 pt-1">
          <div className="flex items-center gap-2.5 rounded-full border-4 border-white bg-white/95 px-6 py-2 text-lg font-black text-[#3E3A35] shadow-lg">
            <span>
              {isPlayingComic
                ? '🎬'
                : isRecording
                ? '🎙️'
                : activeComicPanel === 1
                ? panel1Speaker === 'pipi'
                  ? '🦊'
                  : '🐻'
                : hasRecorded
                ? '⭐'
                : '👉'}
            </span>
            <span>
              {isPlayingComic
                ? '正在播放你的双格动画！'
                : isRecording
                ? `请说出：“${dubbingSentence}”`
                : activeComicPanel === 1
                ? '第 1 步：先听小伙伴说话'
                : hasRecorded
                ? '太棒了！可以回放或完成绘本'
                : `第 2 步：轮到你回复 “${dubbingSentence}”`}
            </span>
          </div>
          {saveError && (
            <div className="rounded-full bg-[#FFEBEE] px-4 py-1 text-xs font-extrabold text-[#C62828] shadow">
              {saveError}
            </div>
          )}
        </div>

        {/* 2-Panel Animated Comic Strip */}
        <div className="relative z-10 flex w-full max-w-5xl flex-1 items-center justify-center gap-6 self-center">
          {/* Panel 1: Matched Speaker (Pipi or Bear) */}
          <button
            type="button"
            onClick={() => {
              setActiveComicPanel(1);
              audioEngine.speak(panel1Question, {
                speaker: panel1Speaker,
                onEnd: () => setActiveComicPanel(2),
              });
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
            {panel1Speaker === 'pipi' ? (
              <PipiMascot mood={activeComicPanel === 1 ? 'waving' : 'happy'} size={145} />
            ) : (
              <div className="-mt-4 scale-75">
                <HungryBear state={activeComicPanel === 1 ? 'eager' : 'idle'} />
              </div>
            )}
          </button>

          <div className="hidden text-4xl font-black text-white drop-shadow md:block">➜</div>

          {/* Panel 2: Child's Voluntary Dubbing Reply */}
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
                轮到你啦 🎤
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
              <VocabVisual item={primaryWord} className="text-7xl drop-shadow" />
            </div>

            <div className="h-2" />
          </div>
        </div>

        {/* Bottom Honest Controls OR Stage 4 Turn-2 Polite Exchange ("Here you are!" -> "Thank you!") */}
        {socialTurn2 === 'asking' ? (
          <div className="relative z-10 flex flex-col items-center gap-3 pb-2 animate-pop-in">
            <div className="rounded-full border-4 border-white bg-[#FFF8E1] px-6 py-1.5 text-lg font-black text-[#E65100] shadow-lg">
              🎁 小伙伴递给你说：“Here you are!” — 点下面礼貌回应吧！
            </div>
            <button
              type="button"
              onClick={handleRespondThankYou}
              className="jelly-btn flex h-20 items-center gap-3 rounded-full border-6 border-white bg-[#66BB6A] px-10 text-2xl font-black text-white shadow-2xl animate-breathe"
            >
              <span>😊</span>
              <span>“Thank you!”</span>
            </button>
          </div>
        ) : (
          <div className="relative z-10 flex items-end justify-center gap-4 pb-1">
            <div className="relative">
              <MicControl
                phase={isPlayingComic ? 'waiting' : micPhase}
                volume={volume}
                errorMessage={micError}
                stopMode
                accentColor="#F06292"
                readyLabel={hasRecorded ? '重新录制原声' : '录制你的回答'}
                listeningLabel={`录音中！请说 “${dubbingSentence}”`}
                disabled={isPlayingComic}
                onPress={() => (isRecording ? handleStopRecord() : handleStartRecord())}
              />
              {showComicActionHand && (
                <span className="pointer-events-none absolute -right-3 -bottom-2 z-20 text-5xl animate-bounce">
                  👆
                </span>
              )}
            </div>

            {hasRecorded && recordedObjectUrl && !isRecording && !isPlayingComic && (
              <button
                type="button"
                onClick={() => playFullComic(recordedObjectUrl)}
                className="jelly-btn mb-1 flex h-18 items-center gap-2 rounded-full border-6 border-white bg-[#4FC3F7] px-6 text-lg font-black text-white shadow-2xl"
              >
                <Play className="h-6 w-6 fill-current" />
                <span>回放原声漫画</span>
              </button>
            )}

            {!isRecording && !isPlayingComic && (
              <button
                type="button"
                onClick={handleTriggerTurn2OrFinish}
                className={`jelly-btn mb-1 flex h-18 items-center gap-2 rounded-full border-6 border-white px-7 text-lg font-black text-white shadow-2xl ${
                  hasRecorded ? 'bg-[#66BB6A] animate-breathe' : 'bg-[#81C784]'
                }`}
              >
                <Check className="h-7 w-7 stroke-[3.5]" />
                <span>
                  {unit.stage === 4
                    ? hasRecorded
                      ? '继续下一轮对话 ➜'
                      : '不录音继续对话 ➜'
                    : hasRecorded
                    ? '完成本课！'
                    : '不录音直接完成'}
                </span>
              </button>
            )}
          </div>
        )}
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
              className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-grab drop-shadow-lg transition-transform active:cursor-grabbing ${
                draggingUid === p.uid ? 'z-30 scale-125' : 'z-10'
              }`}
            >
              <VocabVisual item={p.item} className="text-7xl" />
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
                className="jelly-btn flex h-18 w-18 items-center justify-center rounded-full border-4 border-white bg-white shadow"
              >
                <VocabVisual item={item} className="text-4xl" />
              </button>
            ))}
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                audioEngine.playSceneToComicStinger();
                setPhase('comic');
              }}
              className="jelly-btn flex h-20 w-28 items-center justify-center rounded-full border-6 border-white bg-[#66BB6A] text-white shadow-2xl"
              aria-label="进入双格漫画对话"
            >
              <ArrowRight className="h-11 w-11 stroke-[3]" />
            </button>
            {showSceneNextHand && (
              <span className="pointer-events-none absolute -right-3 -bottom-4 z-20 text-5xl animate-bounce">
                👆
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="h-3" />
    </div>
  );
};
