import { createPortal } from 'react-dom';
import {
  X,
  BarChart2,
  TrendingUp,
  TrendingDown,
  Shield,
  Layers,
  Activity,
} from 'lucide-react';

export default function StockDetailsModal({
  isOpen,
  onClose,
  stockInfo,
  livePrice = 0,
  prevClose = 0,
  metrics = {},
}) {
  if (!isOpen || !stockInfo) return null;

  const safePrice = Number(livePrice) || Number(stockInfo.basePrice) || 100;
  const safePrevClose = Number(prevClose) || safePrice;

  const high52 = Number(metrics?.fiftyTwoWeekHigh) || Number((safePrice * 1.16).toFixed(2));
  const low52 = Number(metrics?.fiftyTwoWeekLow) || Number((safePrice * 0.78).toFixed(2));
  const dayHigh = Number(metrics?.dayHigh) || safePrice;
  const dayLow = Number(metrics?.dayLow) || safePrice;
  const volume = Number(metrics?.volume) || 0;

  const range52Span = Math.max(1, high52 - low52);
  const range52Pct = Math.min(100, Math.max(0, ((safePrice - low52) / range52Span) * 100));

  const pivot = Number(((dayHigh + dayLow + safePrice) / 3).toFixed(2));
  const resistance1 = Number((2 * pivot - dayLow).toFixed(2));
  const support1 = Number((2 * pivot - dayHigh).toFixed(2));

  const change = Number((safePrice - safePrevClose).toFixed(2));
  const changePct = safePrevClose > 0 ? Number(((change / safePrevClose) * 100).toFixed(2)) : 0;

  return createPortal(
    <div
      onClick={onClose}
      className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ backgroundColor: '#0b0b10' }}
        className="bg-[#0b0b10] border-2 border-pink-400/50 rounded-3xl w-full max-w-2xl p-6 md:p-8 shadow-[0_25px_70px_rgba(0,0,0,0.98)] relative overflow-y-auto max-h-[90vh]"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-pink-500/25">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-2xl md:text-3xl font-extrabold text-gradient-subtle">
                {stockInfo.symbol}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-pink-500/20 border border-pink-400/35 text-xs font-extrabold text-pink-200">
                {stockInfo.exchange}
              </span>
              <span className="highlight-badge text-xs">{stockInfo.sector}</span>
            </div>
            <p className="text-xs md:text-sm text-gray-400 mt-1">{stockInfo.name}</p>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-2xl font-extrabold text-gradient-primary">
                ₹{safePrice.toFixed(2)}
              </p>
              <p
                className={`text-xs font-extrabold ${
                  change >= 0 ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {change >= 0 ? '+' : ''}
                {change} ({changePct}%)
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/5 hover:bg-red-500/20 text-gray-400 hover:text-red-300 border border-white/10 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 52-Week Price Range Meter */}
        <div className="my-6 p-4 rounded-2xl bg-[#070709] border border-pink-500/25 space-y-3">
          <div className="flex items-center justify-between text-xs font-extrabold">
            <span className="text-red-400">52W Low: ₹{low52.toFixed(2)}</span>
            <span className="text-gradient-subtle uppercase tracking-wider">
              52-Week Range Position ({range52Pct.toFixed(0)}%)
            </span>
            <span className="text-emerald-400">52W High: ₹{high52.toFixed(2)}</span>
          </div>

          <div className="relative h-2.5 rounded-full bg-white/10 overflow-hidden">
            <div
              style={{ width: `${range52Pct}%` }}
              className="h-full rounded-full bg-gradient-to-r from-red-500 via-orange-400 to-emerald-400 transition-all duration-500"
            />
          </div>
        </div>

        {/* Key Market Statistics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 mb-6">
          <div className="p-3.5 rounded-2xl bg-[#070709] border border-pink-500/20">
            <p className="text-[10px] uppercase tracking-wider text-gray-400 font-bold flex items-center gap-1">
              <TrendingUp className="w-3 h-3 text-emerald-400" /> Day High
            </p>
            <p className="text-sm font-extrabold text-white mt-1">₹{dayHigh.toFixed(2)}</p>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#070709] border border-pink-500/20">
            <p className="text-[10px] uppercase tracking-wider text-gray-400 font-bold flex items-center gap-1">
              <TrendingDown className="w-3 h-3 text-red-400" /> Day Low
            </p>
            <p className="text-sm font-extrabold text-white mt-1">₹{dayLow.toFixed(2)}</p>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#070709] border border-pink-500/20">
            <p className="text-[10px] uppercase tracking-wider text-gray-400 font-bold flex items-center gap-1">
              <Layers className="w-3 h-3 text-pink-400" /> Prev Close
            </p>
            <p className="text-sm font-extrabold text-white mt-1">₹{safePrevClose.toFixed(2)}</p>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#070709] border border-pink-500/20">
            <p className="text-[10px] uppercase tracking-wider text-gray-400 font-bold flex items-center gap-1">
              <Activity className="w-3 h-3 text-orange-400" /> Traded Vol
            </p>
            <p className="text-sm font-extrabold text-orange-300 mt-1">
              {volume > 0 ? volume.toLocaleString('en-IN') : 'Active NSE'}
            </p>
          </div>
        </div>

        {/* Technical Pivot Levels */}
        <div className="p-4 rounded-2xl bg-gradient-to-r from-pink-500/10 to-orange-500/10 border border-orange-500/30 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-gradient-subtle flex items-center gap-1.5">
              <BarChart2 className="w-4 h-4 text-orange-400" /> Key Technical Pivot Zones
            </span>
            <span className="text-[10px] text-pink-200 font-bold">Auto-Calculated</span>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-2.5 rounded-xl bg-[#070709]/90 border border-red-500/30">
              <p className="text-[10px] text-red-400 font-bold">Support (S1)</p>
              <p className="text-sm font-extrabold text-white mt-0.5">₹{support1.toFixed(2)}</p>
            </div>
            <div className="p-2.5 rounded-xl bg-[#070709]/90 border border-pink-400/30">
              <p className="text-[10px] text-pink-300 font-bold">Pivot Point</p>
              <p className="text-sm font-extrabold text-white mt-0.5">₹{pivot.toFixed(2)}</p>
            </div>
            <div className="p-2.5 rounded-xl bg-[#070709]/90 border border-emerald-500/30">
              <p className="text-[10px] text-emerald-400 font-bold">Resistance (R1)</p>
              <p className="text-sm font-extrabold text-white mt-0.5">₹{resistance1.toFixed(2)}</p>
            </div>
          </div>

          <p className="text-[11px] text-gray-300 flex items-center gap-1.5 pt-1">
            <Shield className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            Pro Tip: Place your <strong className="text-red-300">GTT Stop-Loss</strong> just below{' '}
            <strong>₹{support1.toFixed(2)}</strong> and target near{' '}
            <strong className="text-emerald-300">₹{resistance1.toFixed(2)}</strong>.
          </p>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-pink-500 hover:brightness-110 text-white text-xs font-extrabold uppercase tracking-wider shadow-orange-glow transition cursor-pointer"
          >
            Back to Chart & Trade
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}