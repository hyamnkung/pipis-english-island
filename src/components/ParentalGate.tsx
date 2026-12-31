import React, { useMemo, useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';

interface ParentalGateProps {
  onPass: () => void;
  onCancel: () => void;
}

export const ParentalGate: React.FC<ParentalGateProps> = ({ onPass, onCancel }) => {
  const challenge = useMemo(() => {
    const a = 12 + Math.floor(Math.random() * 15);
    const b = 6 + Math.floor(Math.random() * 9);
    const answer = a + b;
    const choices = [answer, answer + 2, answer - 3, answer + 5].sort(() => Math.random() - 0.5);
    return { a, b, answer, choices };
  }, []);

  const [wrong, setWrong] = useState(false);

  const handlePick = (val: number) => {
    if (val === challenge.answer) {
      onPass();
    } else {
      setWrong(true);
      setTimeout(() => setWrong(false), 600);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-6 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-md rounded-[2rem] bg-white p-8 shadow-2xl animate-pop-in">
        <button
          type="button"
          onClick={onCancel}
          className="absolute top-5 right-5 flex h-10 w-10 items-center justify-center rounded-full bg-[#F5F2EC] text-[#7A7267]"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E6F2F8] text-[#4FC3F7]">
            <ShieldCheck className="h-8 w-8" />
          </div>
          <h2 className="mt-3 text-2xl font-black text-[#3E3A35]">家长专区验证</h2>
          <p className="mt-1 text-sm text-[#7A7267]">
            符合儿童应用隐私保护规范，请家长回答以下问题进入
          </p>

          <div className="mt-6 rounded-2xl bg-[#FAF6EE] px-8 py-4 text-3xl font-black text-[#3E3A35]">
            {challenge.a} + {challenge.b} = ?
          </div>

          {wrong && (
            <p className="mt-2 text-sm font-bold text-[#EF5350]">回答不正确，请再试一次</p>
          )}

          <div className="mt-5 grid w-full grid-cols-2 gap-3">
            {challenge.choices.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => handlePick(c)}
                className="jelly-btn rounded-2xl border-2 border-[#E8E0D4] bg-white py-3.5 text-xl font-black text-[#3E3A35] hover:border-[#4FC3F7] hover:bg-[#E6F2F8]"
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
