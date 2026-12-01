import { useState } from 'react';
import { BookOpen, CheckCircle2, Circle, Award } from 'lucide-react';

const LESSONS = [
  {
    id: 1,
    level: 'Beginner',
    title: '1. Reading Green & Red Candlesticks',
    duration: '2 Min Read',
    summary:
      'A green candle means the closing price was higher than the opening price (buyers in control). The thin wicks show the highest and lowest prices reached during that day.',
    rule: 'Never buy solely because of one big green candle—check if it broke above a resistance level.',
  },
  {
    id: 2,
    level: 'Essential',
    title: '2. Why GTT Stop-Loss Saves Your Capital',
    duration: '3 Min Read',
    summary:
      'GTT (Good Till Triggered) automatically sells your stock if the price falls to your predefined Stop-Loss level, preventing a small 3% dip from turning into a 25% portfolio loss.',
    rule: 'Always place your GTT Stop-Loss below the nearest swing low support.',
  },
  {
    id: 3,
    level: 'Pro Rule',
    title: '3. The 1:2 Risk-to-Reward Secret',
    duration: '3 Min Read',
    summary:
      'If you risk ₹1,000 per trade (Stop-Loss) and aim for ₹2,000+ profit (Target), you can remain profitable even if you win only 45% of your trades.',
    rule: 'Skip any setup where the Risk-to-Reward ratio is less than 1:1.5.',
  },
  {
    id: 4,
    level: 'Indian Market',
    title: '4. Hidden Delivery Charges (STT & DP Fees)',
    duration: '2 Min Read',
    summary:
      'Even with zero brokerage on delivery trades, Indian exchanges charge 0.1% STT on buy & sell plus ₹15.93 CDSL DP fee when selling shares from your Demat account.',
    rule: 'Avoid taking tiny ₹500 trades—DP charges alone will eat over 3% of your capital!',
  },
];

export default function AcademyPage() {
  const [completed, setCompleted] = useState([1]);

  function toggleComplete(id) {
    setCompleted((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-2xl p-6 border border-pink-400/30 shadow-pink-glow flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-orange-500/20 text-orange-400">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-white">Swing Trading Academy</h2>
            <p className="text-xs text-pink-200/70">
              Complete these core lessons before risking real capital in the stock market.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#070709] border border-pink-400/30 text-xs font-bold text-pink-200">
          <Award className="w-4 h-4 text-orange-400" />
          Completed: {completed.length} / {LESSONS.length}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {LESSONS.map((lesson) => {
          const isDone = completed.includes(lesson.id);
          return (
            <div
              key={lesson.id}
              className={`glass-panel rounded-2xl p-5 border transition flex flex-col justify-between ${
                isDone ? 'border-emerald-500/40' : 'border-pink-400/25'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-pink-500/20 text-pink-300 text-[10px] font-extrabold uppercase">
                    {lesson.level}
                  </span>
                  <span className="text-[11px] text-gray-400">{lesson.duration}</span>
                </div>

                <h3 className="text-base font-extrabold text-white mb-2">{lesson.title}</h3>
                <p className="text-xs text-gray-300 leading-relaxed">{lesson.summary}</p>

                <div className="mt-4 p-3 rounded-xl bg-orange-500/10 border border-orange-500/25 text-xs text-orange-200">
                  <strong>Golden Rule:</strong> {lesson.rule}
                </div>
              </div>

              <button
                onClick={() => toggleComplete(lesson.id)}
                className={`mt-4 w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
                  isDone
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'bg-orange-500 hover:bg-orange-600 text-white shadow-orange-glow'
                }`}
              >
                {isDone ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" /> Lesson Completed
                  </>
                ) : (
                  <>
                    <Circle className="w-4 h-4" /> Mark as Learned
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}