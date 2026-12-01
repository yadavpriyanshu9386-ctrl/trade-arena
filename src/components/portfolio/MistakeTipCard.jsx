import { Lightbulb, ShieldCheck, AlertTriangle } from 'lucide-react';
import { useAuthWallet } from '../../context/AuthWalletContext';

export default function MistakeTipCard() {
  const { holdings, orders, user } = useAuthWallet();

  // Check if any active trade has NO Stop-Loss
  const unprotectedTrade = holdings.find((h) => !h.stop_loss);

  let tip = {
    type: 'good',
    title: 'Pro Trading Discipline',
    text: 'Always risk only 1%–2% of your ₹1,00,000 virtual capital per swing trade and let GTT Stop-Loss protect your downside.',
  };

  if (unprotectedTrade) {
    tip = {
      type: 'warn',
      title: `Risk Alert on ${unprotectedTrade.symbol}!`,
      text: `You bought ${unprotectedTrade.symbol} without a GTT Stop-Loss. In real markets, trading without a stop-loss can wipe out weeks of profit in a single gap-down.`,
    };
  } else if (orders.length >= 6 && user.win_count / Math.max(1, user.total_trades) < 0.4) {
    tip = {
      type: 'warn',
      title: 'Over-Trading Detected',
      text: 'Your win rate is below 40%. Avoid jumping into random candles—wait for clear support bounces and aim for at least a 1:2 Risk-to-Reward ratio.',
    };
  }

  return (
    <div
      className={`glass-panel rounded-2xl p-4 border flex items-start gap-3.5 ${
        tip.type === 'warn'
          ? 'border-orange-500/40 bg-orange-500/10'
          : 'border-pink-400/30'
      }`}
    >
      <div className="p-2.5 rounded-xl bg-orange-500/20 text-orange-400 shrink-0">
        {tip.type === 'warn' ? (
          <AlertTriangle className="w-5 h-5" />
        ) : (
          <Lightbulb className="w-5 h-5" />
        )}
      </div>
      <div>
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-bold text-white">{tip.title}</h3>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-pink-500/20 text-pink-300 font-semibold flex items-center gap-1">
            <ShieldCheck className="w-3 h-3" /> Coach Tip
          </span>
        </div>
        <p className="text-xs text-pink-100/80 mt-1 leading-relaxed">{tip.text}</p>
      </div>
    </div>
  );
}