import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Search,
  ShieldAlert,
  TrendingUp,
  TrendingDown,
  Target,
  Clock,
  Activity,
  BarChart3,
  ArrowUpRight,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Cpu,
} from 'lucide-react';
import { NSE_STOCKS } from '../utils/nseStocksList';

const QUICK_PICKS = ['TATASTEEL', 'RELIANCE', 'BEL', 'SBIN', 'SUZLON', 'MOREPENLAB', 'BLS', 'V2RETAIL'];

// Compute 14-period RSI from closing prices
function calculateRSI(closes, period = 14) {
  if (!closes || closes.length <= period) return 50;
  let gains = 0;
  let losses = 0;
  for (let i = closes.length - period; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) gains += diff;
    else losses += Math.abs(diff);
  }
  const avgGain = gains / period;
  const avgLoss = losses / period;
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return Number((100 - 100 / (1 + rs)).toFixed(1));
}

// Compute EMA
function calculateEMA(closes, period) {
  if (!closes || closes.length === 0) return 0;
  const k = 2 / (period + 1);
  let ema = closes[0];
  for (let i = 1; i < closes.length; i++) {
    ema = closes[i] * k + ema * (1 - k);
  }
  return Number(ema.toFixed(2));
}

export default function AiScannerPage({ onSelectSymbol }) {
  const navigate = useNavigate();

  const [selectedSymbol, setSelectedSymbol] = useState('TATASTEEL');
  const [query, setQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const [analyzing, setAnalyzing] = useState(false);
  const [scanData, setScanData] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Search across all 2,100+ NSE & BSE stocks
  const searchMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return NSE_STOCKS.slice(0, 15);
    return NSE_STOCKS.filter(
      (s) =>
        s.symbol.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        (s.sector || '').toLowerCase().includes(q)
    ).slice(0, 18);
  }, [query]);

  // Run Deep Technical & Risk Analysis on selected symbol
  async function runAiScan(symToScan) {
    const targetSym = (symToScan || selectedSymbol).toUpperCase();
    const stockMeta = NSE_STOCKS.find((s) => s.symbol === targetSym) || {
      symbol: targetSym,
      name: `${targetSym} Limited`,
      sector: 'NSE Equity',
      exchange: 'NSE',
    };

    setSelectedSymbol(targetSym);
    setAnalyzing(true);
    setErrorMsg('');

    try {
      const res = await fetch(
        `/api/stock?symbol=${encodeURIComponent(targetSym)}&exchange=${stockMeta.exchange}&timeframe=1d`
      );
      if (!res.ok) throw new Error('Exchange feed unavailable for this symbol');
      const data = await res.json();

      const price = Number(data.regularMarketPrice || 0);
      const prevClose = Number(data.previousClose || price);
      const candles = Array.isArray(data.candles) ? data.candles : [];
      const closes = candles.map((c) => c.close);

      const high52 = Number(data.fiftyTwoWeekHigh || price * 1.15);
      const low52 = Number(data.fiftyTwoWeekLow || price * 0.78);
      const dayHigh = Number(data.dayHigh || price);
      const dayLow = Number(data.dayLow || price);

      // 1. Technical Indicators
      const rsi14 = calculateRSI(closes, 14);
      const ema20 = calculateEMA(closes, 20) || price;
      const ema50 = calculateEMA(closes, 50) || price;

      // 2. Daily Return Volatility (Standard Deviation %)
      const returns = [];
      for (let i = 1; i < closes.length; i++) {
        if (closes[i - 1] > 0) {
          returns.push(((closes[i] - closes[i - 1]) / closes[i - 1]) * 100);
        }
      }
      const meanRet =
        returns.length > 0 ? returns.reduce((a, b) => a + b, 0) / returns.length : 0;
      const dailyStdDev =
        returns.length > 1
          ? Math.sqrt(
              returns.reduce((acc, r) => acc + Math.pow(r - meanRet, 2), 0) / returns.length
            )
          : 1.8;

      // 3. 52-Week Range Position %
      const range52Pct = Math.min(
        100,
        Math.max(0, ((price - low52) / Math.max(1, high52 - low52)) * 100)
      );

      // 4. Overall 6-Month Performance %
      const startClose = closes[0] || prevClose;
      const periodReturnPct =
        startClose > 0 ? Number((((price - startClose) / startClose) * 100).toFixed(2)) : 0;

      // 5. Risk Score (0 to 100)
      let riskScore = Math.round(dailyStdDev * 18 + (range52Pct > 85 ? 18 : 0) + (rsi14 > 72 ? 15 : 0));
      riskScore = Math.min(96, Math.max(18, riskScore));

      const riskLevel =
        riskScore <= 38 ? 'LOW RISK' : riskScore <= 68 ? 'MODERATE RISK' : 'HIGH VOLATILITY';

      // 6. Pivot Support & Resistance Levels
      const pivot = Number(((dayHigh + dayLow + price) / 3).toFixed(2));
      const support1 = Number((2 * pivot - dayHigh).toFixed(2));
      const resistance1 = Number((2 * pivot - dayLow).toFixed(2));
      const resistance2 = Number((pivot + (dayHigh - dayLow)).toFixed(2));

      // 7. Actionable Swing/Positional Setup
      const suggestedStopLoss = Number(Math.min(support1 * 0.992, price * 0.96).toFixed(2));
      const suggestedTarget1 = Number(Math.max(resistance1, price * 1.045).toFixed(2));
      const suggestedTarget2 = Number(Math.max(resistance2, price * 1.09).toFixed(2));

      const riskPerShare = Math.max(0.5, price - suggestedStopLoss);
      const rewardPerShare = Math.max(0.5, suggestedTarget1 - price);
      const rrRatio = (rewardPerShare / riskPerShare).toFixed(2);

      // 8. AI Verdict & Holding Horizon
      let verdict = 'ACCUMULATE ON DIPS';
      let verdictTone = 'BULLISH';
      let holdingHorizon = '2 – 4 Weeks (Swing CNC)';
      let evaluationSummary = `${stockMeta.symbol} is trading ${
        price >= ema20 ? 'above' : 'below'
      } its 20-EMA (₹${ema20}) with a 14-day RSI of ${rsi14}. `;

      if (price > ema20 && ema20 > ema50 && rsi14 >= 50 && rsi14 <= 70) {
        verdict = 'STRONG BULLISH MOMENTUM';
        verdictTone = 'BULLISH';
        holdingHorizon = '1 – 3 Weeks (Momentum Swing)';
        evaluationSummary +=
          'Golden EMA alignment confirms institutional buying strength with healthy room before overbought territory.';
      } else if (rsi14 > 72) {
        verdict = 'OVERBOUGHT — WAIT FOR PULLBACK';
        verdictTone = 'CAUTION';
        holdingHorizon = 'Intraday Scalping Only';
        evaluationSummary +=
          'RSI is elevated above 72; chasing at peak carries pullback risk toward 20-EMA support.';
      } else if (rsi14 < 34) {
        verdict = 'OVERSOLD BOUNCE CANDIDATE';
        verdictTone = 'BULLISH';
        holdingHorizon = '3 – 6 Weeks (Reversal Swing)';
        evaluationSummary +=
          'Deep oversold RSI near lower range offers an attractive risk-reward bounce setup with strict GTT stop-loss.';
      } else if (price < ema50) {
        verdict = 'WEAK TREND — STRICT SL REQUIRED';
        verdictTone = 'BEARISH';
        holdingHorizon = 'Intraday MIS / Short-Term';
        evaluationSummary +=
          'Trading below 50-EMA resistance; wait for a confirmed breakout above ₹' +
          ema50 +
          ' before deploying large capital.';
      } else {
        evaluationSummary +=
          'Consolidating in a balanced range; ideal for staggered entries near support ₹' +
          support1 +
          '.';
      }

      setScanData({
        meta: stockMeta,
        price,
        prevClose,
        dayChangePct:
          prevClose > 0 ? Number((((price - prevClose) / prevClose) * 100).toFixed(2)) : 0,
        high52,
        low52,
        range52Pct: Number(range52Pct.toFixed(1)),
        periodReturnPct,
        rsi14,
        ema20,
        ema50,
        dailyStdDev: Number(dailyStdDev.toFixed(2)),
        riskScore,
        riskLevel,
        support1,
        pivot,
        resistance1,
        suggestedStopLoss,
        suggestedTarget1,
        suggestedTarget2,
        rrRatio,
        verdict,
        verdictTone,
        holdingHorizon,
        evaluationSummary,
      });
    } catch (err) {
      setErrorMsg(err.message || 'Failed to analyze stock.');
    } finally {
      setAnalyzing(false);
    }
  }

  useEffect(() => {
    runAiScan('TATASTEEL');
  }, []);

  function handleTradeNow() {
    if (onSelectSymbol && scanData?.meta?.symbol) {
      onSelectSymbol(scanData.meta.symbol);
    }
    navigate('/arena');
  }

  return (
    <div className="space-y-6 page-transition">
      {/* Header Banner */}
      <div
        style={{ backgroundColor: '#09090e' }}
        className="card-3d bg-[#09090e] rounded-3xl p-6 border border-pink-400/35 flex flex-wrap items-center justify-between gap-4 shadow-xl"
      >
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pink-500/15 border border-pink-400/35 text-[11px] font-extrabold text-pink-200">
            <Cpu className="w-3.5 h-3.5 text-orange-400" />
            1-Click Quantitative & Technical AI Engine
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold text-gradient-subtle">
            AI Stock Scanner <span className="text-gradient-primary">& Risk Meter</span>
          </h2>
          <p className="text-xs md:text-sm text-gray-300">
            Scan any of <span className="highlight-badge">{NSE_STOCKS.length}+ NSE/BSE Stocks</span>{' '}
            for volatility risk score, EMA trend alignment, GTT stop-loss, and target zones.
          </p>
        </div>
      </div>

      {/* Search & 1-Click Scan Control Box */}
      <div
        style={{ backgroundColor: '#09090e' }}
        className="bg-[#09090e] rounded-2xl p-5 border border-pink-500/30 space-y-4 relative z-20"
      >
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <div className="flex items-center rounded-xl bg-[#050508] border border-pink-500/35 focus-within:border-orange-400 px-4 py-3">
              <Search className="w-4 h-4 text-orange-400 mr-3 shrink-0" />
              <input
                type="text"
                placeholder={`Search stock to AI-scan (Active: ${selectedSymbol})...`}
                value={query}
                onFocus={() => setDropdownOpen(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setDropdownOpen(true);
                }}
                className="w-full bg-transparent text-sm text-white font-semibold placeholder-gray-500 focus:outline-none"
              />
            </div>

            {dropdownOpen && (
              <div
                style={{ backgroundColor: '#09090e' }}
                className="absolute left-0 right-0 mt-2 rounded-2xl bg-[#09090e] border-2 border-pink-400/50 shadow-2xl max-h-64 overflow-y-auto z-50 divide-y divide-pink-500/15"
              >
                {searchMatches.map((st) => (
                  <button
                    key={st.symbol}
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setDropdownOpen(false);
                      runAiScan(st.symbol);
                    }}
                    className="w-full px-4 py-2.5 flex items-center justify-between text-left hover:bg-[#171222] transition cursor-pointer"
                  >
                    <div>
                      <span className="text-xs font-extrabold text-white">{st.symbol}</span>
                      <span className="ml-2 text-[10px] text-pink-300">{st.exchange}</span>
                      <p className="text-[11px] text-gray-400 truncate">{st.name}</p>
                    </div>
                    <span className="text-[11px] font-bold text-orange-400">Scan →</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={analyzing}
            onClick={() => runAiScan(selectedSymbol)}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-orange-500 via-pink-500 to-amber-500 hover:brightness-110 text-white text-xs font-extrabold uppercase tracking-wider shadow-orange-glow flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
          >
            <Sparkles className={`w-4 h-4 ${analyzing ? 'animate-spin' : ''}`} />
            {analyzing ? 'Scanning Live Data...' : `Run AI Scan (${selectedSymbol})`}
          </button>
        </div>

        {/* Quick Scan Preset Chips */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-extrabold text-gray-400 uppercase tracking-wider">
            Quick Scan:
          </span>
          {QUICK_PICKS.map((sym) => (
            <button
              key={sym}
              type="button"
              onClick={() => runAiScan(sym)}
              className={`px-3 py-1 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                selectedSymbol === sym
                  ? 'bg-orange-500/25 text-orange-300 border border-orange-400/50'
                  : 'bg-[#12121a] text-gray-300 hover:text-white border border-pink-500/20'
              }`}
            >
              {sym}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-red-500/15 border border-red-500/45 text-xs font-bold text-red-200">
          {errorMsg}
        </div>
      )}

      {/* AI Analysis Output Grid */}
      {scanData && (
        <div className="space-y-6 page-transition">
          {/* Top Verdict + Risk Meter Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left 7 Cols: AI Evaluation & Verdict */}
            <div
              style={{ backgroundColor: '#09090e' }}
              className="lg:col-span-7 card-3d bg-[#09090e] rounded-3xl p-6 border border-pink-400/35 flex flex-col justify-between space-y-5 shadow-xl"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-2xl font-extrabold text-white">{scanData.meta.symbol}</h3>
                    <span className="px-2.5 py-0.5 rounded-full bg-pink-500/20 text-pink-200 text-[11px] font-extrabold border border-pink-400/35">
                      {scanData.meta.exchange} • {scanData.meta.sector}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">{scanData.meta.name}</p>
                </div>

                <div className="text-right">
                  <p className="text-2xl font-extrabold text-gradient-primary">
                    ₹{scanData.price.toFixed(2)}
                  </p>
                  <p
                    className={`text-xs font-extrabold ${
                      scanData.dayChangePct >= 0 ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {scanData.dayChangePct >= 0 ? '+' : ''}
                    {scanData.dayChangePct}% Today
                  </p>
                </div>
              </div>

              {/* AI Verdict Pill */}
              <div
                className={`p-4 rounded-2xl border space-y-2 ${
                  scanData.verdictTone === 'BULLISH'
                    ? 'bg-emerald-500/10 border-emerald-500/40'
                    : scanData.verdictTone === 'CAUTION'
                    ? 'bg-amber-500/10 border-amber-500/40'
                    : 'bg-red-500/10 border-red-500/40'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-white flex items-center gap-1.5">
                    {scanData.verdictTone === 'BULLISH' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-400" />
                    )}
                    AI Verdict: {scanData.verdict}
                  </span>
                  <span className="text-[11px] font-extrabold text-pink-200 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-orange-400" />
                    {scanData.holdingHorizon}
                  </span>
                </div>
                <p className="text-xs text-gray-200 leading-relaxed">
                  {scanData.evaluationSummary}
                </p>
              </div>

              {/* Technical Indicators Snapshot */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-[#050508] border border-pink-500/20">
                  <p className="text-[10px] text-gray-400 font-bold">RSI (14-Day)</p>
                  <p className="text-base font-extrabold text-white mt-0.5">{scanData.rsi14}</p>
                </div>
                <div className="p-3 rounded-xl bg-[#050508] border border-pink-500/20">
                  <p className="text-[10px] text-gray-400 font-bold">20-Day EMA</p>
                  <p className="text-base font-extrabold text-pink-300 mt-0.5">
                    ₹{scanData.ema20}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-[#050508] border border-pink-500/20">
                  <p className="text-[10px] text-gray-400 font-bold">50-Day EMA</p>
                  <p className="text-base font-extrabold text-sky-300 mt-0.5">
                    ₹{scanData.ema50}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-[#050508] border border-pink-500/20">
                  <p className="text-[10px] text-gray-400 font-bold">6M Trend</p>
                  <p
                    className={`text-base font-extrabold mt-0.5 ${
                      scanData.periodReturnPct >= 0 ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {scanData.periodReturnPct >= 0 ? '+' : ''}
                    {scanData.periodReturnPct}%
                  </p>
                </div>
              </div>
            </div>

            {/* Right 5 Cols: Dynamic Risk & Volatility Meter */}
            <div
              style={{ backgroundColor: '#09090e' }}
              className="lg:col-span-5 card-3d bg-[#09090e] rounded-3xl p-6 border border-pink-400/35 flex flex-col justify-between space-y-5 shadow-xl"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-gradient-subtle flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-orange-400" />
                  Live Volatility Risk Meter
                </span>
                <span
                  className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold border ${
                    scanData.riskScore <= 38
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      : scanData.riskScore <= 68
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                      : 'bg-red-500/20 text-red-300 border-red-500/40'
                  }`}
                >
                  {scanData.riskLevel}
                </span>
              </div>

              {/* Risk Score Gauge Bar */}
              <div className="space-y-2">
                <div className="flex items-baseline justify-between">
                  <span className="text-4xl font-extrabold text-gradient-primary">
                    {scanData.riskScore}
                    <span className="text-base text-gray-400">/100</span>
                  </span>
                  <span className="text-xs text-gray-300 font-bold">
                    Daily Swing: ±{scanData.dailyStdDev}%
                  </span>
                </div>

                <div className="h-3.5 rounded-full bg-white/10 overflow-hidden p-0.5">
                  <div
                    style={{ width: `${scanData.riskScore}%` }}
                    className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-amber-400 to-red-500 transition-all duration-700"
                  />
                </div>
                <div className="flex justify-between text-[10px] text-gray-400 font-bold">
                  <span>0 (Safe Blue-Chip)</span>
                  <span>50 (Moderate)</span>
                  <span>100 (High Beta)</span>
                </div>
              </div>

              {/* 52-Week Position */}
              <div className="p-3.5 rounded-2xl bg-[#050508] border border-pink-500/20 space-y-2">
                <div className="flex justify-between text-[11px] font-bold">
                  <span className="text-red-400">52W Low: ₹{scanData.low52}</span>
                  <span className="text-pink-200">{scanData.range52Pct}% Range</span>
                  <span className="text-emerald-400">52W High: ₹{scanData.high52}</span>
                </div>
                <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    style={{ width: `${scanData.range52Pct}%` }}
                    className="h-full bg-gradient-to-r from-pink-500 to-orange-400"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Actionable Trade Plan (Entry, GTT Stop-Loss, Targets & Direct Launch) */}
          <div
            style={{ backgroundColor: '#09090e' }}
            className="bg-[#09090e] rounded-3xl p-6 border-2 border-orange-400/40 flex flex-wrap items-center justify-between gap-6 shadow-xl"
          >
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 flex-1 min-w-[280px]">
              <div className="p-3.5 rounded-2xl bg-[#050508] border border-pink-500/25">
                <p className="text-[10px] uppercase text-gray-400 font-bold flex items-center gap-1">
                  <Layers className="w-3 h-3 text-pink-400" /> Support Zone
                </p>
                <p className="text-base font-extrabold text-white mt-1">₹{scanData.support1}</p>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#050508] border border-red-500/35">
                <p className="text-[10px] uppercase text-red-400 font-bold flex items-center gap-1">
                  <ShieldAlert className="w-3 h-3" /> GTT Stop-Loss
                </p>
                <p className="text-base font-extrabold text-red-300 mt-1">
                  ₹{scanData.suggestedStopLoss}
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#050508] border border-emerald-500/35">
                <p className="text-[10px] uppercase text-emerald-400 font-bold flex items-center gap-1">
                  <Target className="w-3 h-3" /> Target 1 / Target 2
                </p>
                <p className="text-base font-extrabold text-emerald-300 mt-1">
                  ₹{scanData.suggestedTarget1} / ₹{scanData.suggestedTarget2}
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#050508] border border-orange-500/35">
                <p className="text-[10px] uppercase text-orange-300 font-bold flex items-center gap-1">
                  <BarChart3 className="w-3 h-3" /> Risk : Reward
                </p>
                <p className="text-base font-extrabold text-gradient-primary mt-1">
                  1 : {scanData.rrRatio}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleTradeNow}
              className="px-6 py-4 rounded-2xl bg-gradient-to-r from-orange-500 via-pink-500 to-amber-500 hover:brightness-110 text-white text-xs font-extrabold uppercase tracking-wider shadow-orange-glow flex items-center gap-2 transition hover:scale-105 cursor-pointer shrink-0"
            >
              Trade {scanData.meta.symbol} in Arena
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}