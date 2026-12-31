import React, { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { audioEngine } from '../engine/audioEngine';
import { PipiMascot } from './PipiMascot';
import { ParentalGate } from './ParentalGate';

interface SleepOverlayProps {
  onWakeUp: () => void;
}

export const SleepOverlay: React.FC<SleepOverlayProps> = ({ onWakeUp }) => {
  const [askGate, setAskGate] = useState(false);

  useEffect(() => {
    audioEngine.stopBgm();
    audioEngine.speak('Yawn... Pipi is sleepy! Time to rest your eyes! See you tomorrow!', {
      rate: 0.8,
      pitch: 1.05,
    });
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-b from-[#283593] via-[#3949AB] to-[#5C6BC0] px-8 text-white"
    >
      <div className="mb-4 flex items-center gap-3 text-4xl">
        <Moon className="h-10 w-10 text-[#FFD54F]" />
        <span>✨ 🌙 ⭐</span>
      </div>

      <PipiMascot mood="sleepy" size={180} />

      <h2 className="mt-4 text-3xl font-black">Time to Rest! Good Night, Pipi!</h2>
      <p className="mt-2 text-lg text-white/80">
        已经玩了很棒的一段时间啦，让小眼睛休息一下，去和爸爸妈妈聊聊天或玩玩具吧！
      </p>

      <button
        type="button"
        onClick={() => setAskGate(true)}
        className="jelly-btn mt-8 flex items-center gap-2 rounded-full bg-white/20 px-7 py-3 text-base font-extrabold text-white backdrop-blur-sm hover:bg-white/30"
      >
        <Sun className="h-5 w-5 text-[#FFD54F]" />
        家长验证后继续体验
      </button>

      {askGate && (
        <ParentalGate
          onPass={() => {
            setAskGate(false);
            onWakeUp();
          }}
          onCancel={() => setAskGate(false)}
        />
      )}
    </div>
  );
};
