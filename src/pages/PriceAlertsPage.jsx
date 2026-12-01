import { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BellRing,
  PlusCircle,
  Search,
  Volume2,
  VolumeX,
  Trash2,
  CheckCircle2,
  Radio,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { NSE_STOCKS } from '../utils/nseStocksList';
import { useAuthWallet } from '../context/AuthWalletContext';

const ALERTS_STORAGE_KEY = 'trade_arena_price_alarms_v1';

// Play crisp Web Audio API chime when a price alarm triggers
function playAlarmChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [880, 1174.66, 1318.51]; // A5 -> D6 -> E6
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.14);
      gain.gain.setValueAtTime(0.18, ctx.currentTime + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.14 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.14);
      osc.stop(ctx.currentTime + idx * 0.14 + 0.36);
    });
  } catch {
    // Ignore if browser blocks audio before interaction
  }
}

export default function PriceAlertsPage({ onSelectSymbol }) {
  const { user, showToast } = useAuthWallet();
  const navigate = useNavigate();

  const storageKey = `${ALERTS_STORAGE_KEY}_${user?.identifier || 'guest'}`;

  const [alerts, setAlerts] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  // Form states
  const [selectedSymbol, setSelectedSymbol] = useState('TATASTEEL');
  const [query, setQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [condition, setCondition] = useState('ABOVE'); // 'ABOVE' | 'BELOW'
  const [targetPrice, setTargetPrice] = useState('');
  const [note, setNote] = useState('');

  // Live quotes state
  const [liveQuotes, setLiveQuotes] = useState({});
  const [syncing, setSyncing] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const triggeredIdsRef = useRef(new Set());

  // Persist alerts to localStorage
  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(alerts));
  }, [alerts, storageKey]);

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

  // Collect all symbols we need live prices for (selected form symbol + active alert symbols)
  const trackedSymbols = useMemo(() => {
    const set = new Set([selectedSymbol]);
    alerts.forEach((a) => {
      if (a.symbol) set.add(a.symbol);
    });
    return Array.from(set).slice(0, 25);
  }, [selectedSymbol, alerts]);

  // Poll live prices & check trigger conditions every 6 seconds
  useEffect(() => {
    if (trackedSymbols.length === 0) return;
    let cancelled = false;

    async function checkLivePrices() {
      setSyncing(true);
      try {
        const tickers = trackedSymbols
          .map((sym) => {
            const meta = NSE_STOCKS.find((s) => s.symbol === sym);
            return `${sym}${meta?.exchange === 'BSE' ? '.BO' : '.NS'}`;
          })
          .join(',');

        const res = await fetch(`/api/stocks/quotes?symbols=${encodeURIComponent(tickers)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled || !data?.quotes) return;

        setLiveQuotes((prev) => ({ ...prev, ...data.quotes }));

        // Evaluate active alarms
        setAlerts((prevAlerts) => {
          let anyTriggered = false;
          const updated = prevAlerts.map((alarm) => {
            if (alarm.status !== 'ACTIVE') return alarm;
            const meta = NSE_STOCKS.find((s) => s.symbol === alarm.symbol);
            const ticker = `${alarm.symbol}${meta?.exchange === 'BSE' ? '.BO' : '.NS'}`;
            const currentLtp = data.quotes[ticker]?.price;
            if (typeof currentLtp !== 'number') return alarm;

            const isHit =
              alarm.condition === 'ABOVE'
                ? currentLtp >= Number(alarm.targetPrice)
                : currentLtp <= Number(alarm.targetPrice);

            if (isHit && !triggeredIdsRef.current.has(alarm.id)) {
              triggeredIdsRef.current.add(alarm.id);
              anyTriggered = true;
              if (soundEnabled) playAlarmChime();
              if (showToast) {
                showToast(
                  `ALARM HIT: ${alarm.symbol} reached ₹${currentLtp.toFixed(2)} (${
                    alarm.condition === 'ABOVE' ? 'Target' : 'Stop-Loss'
                  } ₹${alarm.targetPrice})`,
                  'success'
                );
              }
              return {
                ...alarm,
                status: 'TRIGGERED',
                triggeredAt: new Date().toISOString(),
                triggeredPrice: currentLtp,
              };
            }
            return alarm;
          });

          return anyTriggered ? updated : prevAlerts;
        });
      } catch {
        // Keep last snapshot on temporary network error
      } finally {
        if (!cancelled) setSyncing(false);
      }
    }

    checkLivePrices();
    const timer = setInterval(checkLivePrices, 6000);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [trackedSymbols, soundEnabled, showToast]);

  // Current LTP of the stock selected in the creation form
  const selectedStockMeta = useMemo(
    () =>
      NSE_STOCKS.find((s) => s.symbol === selectedSymbol) || {
        symbol: selectedSymbol,
        name: `${selectedSymbol} Limited`,
        exchange: 'NSE',
        basePrice: 100,
      },
    [selectedSymbol]
  );

  const selectedTicker = `${selectedStockMeta.symbol}${
    selectedStockMeta.exchange === 'BSE' ? '.BO' : '.NS'
  }`;
  const currentSelectedLtp =
    liveQuotes[selectedTicker]?.price ?? selectedStockMeta.basePrice ?? 100;

  function applyQuickOffset(pct) {
    const computed = Number((currentSelectedLtp * (1 + pct / 100)).toFixed(2));
    setTargetPrice(String(computed));
    setCondition(pct >= 0 ? 'ABOVE' : 'BELOW');
  }

  function handleCreateAlarm(e) {
    e.preventDefault();
    const numericTarget = Number(targetPrice);
    if (!selectedSymbol || !Number.isFinite(numericTarget) || numericTarget <= 0) return;

    const newAlarm = {
      id: `ALM_${Date.now()}`,
      symbol: selectedSymbol,
      exchange: selectedStockMeta.exchange,
      condition,
      targetPrice: Number(numericTarget.toFixed(2)),
      note:
        note.trim() ||
        (condition === 'ABOVE' ? 'Breakout / Profit Target' : 'Support / Stop-Loss Alert'),
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
    };

    setAlerts((prev) => [newAlarm, ...prev]);
    setTargetPrice('');
    setNote('');
    if (showToast) {
      showToast(
        `Alarm set for ${selectedSymbol} ${condition === 'ABOVE' ? '≥' : '≤'} ₹${numericTarget.toFixed(
          2
        )}`,
        'success'
      );
    }
  }

  function handleRearmAlarm(id) {
    triggeredIdsRef.current.delete(id);
    setAlerts((prev) =>
      prev.map((a) =>
        a.id === id ? { ...a, status: 'ACTIVE', triggeredAt: null, triggeredPrice: null } : a
      )
    );
  }

  function handleDeleteAlarm(id) {
    triggeredIdsRef.current.delete(id);
    setAlerts((prev) => prev.filter((a) => a.id !== id));
  }

  function handleOpenChart(sym) {
    if (onSelectSymbol) onSelectSymbol(sym);
    navigate('/arena');
  }

  const activeCount = alerts.filter((a) => a.status === 'ACTIVE').length;
  const triggeredCount = alerts.filter((a) => a.status === 'TRIGGERED').length;

  return (
    <div className="space-y-6 page-transition">
      {/* Header Banner */}
      <div
        style={{ backgroundColor: '#09090e' }}
        className="card-3d bg-[#09090e] rounded-3xl p-6 border border-pink-400/35 flex flex-wrap items-center justify-between gap-4 shadow-xl"
      >
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pink-500/15 border border-pink-400/35 text-[11px] font-extrabold text-pink-200">
            <Radio className={`w-3.5 h-3.5 text-emerald-400 ${syncing ? 'animate-spin' : 'animate-pulse'}`} />
            Real-Time Exchange Price Watcher ({activeCount} Active • {triggeredCount} Triggered)
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold text-gradient-subtle">
            Live Price <span className="text-gradient-primary">Alarms & Breakout Alerts</span>
          </h2>
          <p className="text-xs md:text-sm text-gray-300">
            Set custom target or support triggers across{' '}
            <span className="highlight-badge">{NSE_STOCKS.length}+ NSE & BSE Stocks</span> with
            instant sound + popup notifications.
          </p>
        </div>

        {/* Sound Controls */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              playAlarmChime();
              if (showToast) showToast('Alarm audio chime tested!', 'info');
            }}
            className="px-3.5 py-2.5 rounded-xl bg-[#14141d] hover:bg-pink-500/20 border border-pink-500/35 text-xs font-extrabold text-pink-200 transition cursor-pointer"
          >
            Test Chime
          </button>

          <button
            type="button"
            onClick={() => setSoundEnabled((prev) => !prev)}
            className={`px-4 py-2.5 rounded-xl border text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
              soundEnabled
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                : 'bg-red-500/15 text-red-300 border-red-500/40'
            }`}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            {soundEnabled ? 'Sound ON' : 'Muted'}
          </button>
        </div>
      </div>

      {/* Main Grid: Create New Alarm Form (5 Cols) + Active & Triggered Alarms List (7 Cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT 5 COLS: Create Alarm Card */}
        <form
          onSubmit={handleCreateAlarm}
          style={{ backgroundColor: '#09090e' }}
          className="lg:col-span-5 bg-[#09090e] rounded-3xl p-6 border border-pink-400/35 space-y-4 h-fit shadow-xl"
        >
          <h3 className="text-base font-extrabold text-gradient-subtle flex items-center gap-2">
            <PlusCircle className="w-4 h-4 text-orange-400" />
            Create New Price Alarm
          </h3>

          {/* Stock Search Selector */}
          <div className="relative">
            <label className="block text-[11px] font-extrabold uppercase text-pink-200 mb-1">
              Select Stock (Active: {selectedSymbol})
            </label>
            <div className="flex items-center rounded-xl bg-[#050508] border border-pink-500/35 focus-within:border-orange-400 px-3.5 py-2.5">
              <Search className="w-4 h-4 text-orange-400 mr-2.5 shrink-0" />
              <input
                type="text"
                value={query}
                onFocus={() => setDropdownOpen(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setDropdownOpen(true);
                }}
                placeholder={`Search ${NSE_STOCKS.length}+ stocks...`}
                className="w-full bg-transparent text-xs text-white font-semibold placeholder-gray-500 focus:outline-none"
              />
            </div>

            {dropdownOpen && (
              <div
                style={{ backgroundColor: '#09090e' }}
                className="absolute left-0 right-0 mt-1.5 rounded-2xl bg-[#09090e] border-2 border-pink-400/50 shadow-2xl max-h-56 overflow-y-auto z-50 divide-y divide-pink-500/15"
              >
                {searchMatches.map((st) => (
                  <button
                    key={st.symbol}
                    type="button"
                    onClick={() => {
                      setSelectedSymbol(st.symbol);
                      setQuery('');
                      setDropdownOpen(false);
                    }}
                    className="w-full px-3.5 py-2 flex items-center justify-between text-left hover:bg-[#171222] transition cursor-pointer"
                  >
                    <div>
                      <span className="text-xs font-extrabold text-white">{st.symbol}</span>
                      <span className="ml-1.5 text-[10px] text-pink-300">{st.exchange}</span>
                      <p className="text-[10px] text-gray-400 truncate">{st.name}</p>
                    </div>
                    <span className="text-[10px] font-bold text-orange-400">Select</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Live LTP Box + Quick Offset Buttons */}
          <div className="p-3.5 rounded-2xl bg-[#050508] border border-pink-500/25 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-400 font-bold">Current {selectedSymbol} LTP:</span>
              <span className="text-base font-extrabold text-gradient-primary">
                ₹{Number(currentSelectedLtp).toFixed(2)}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {[
                { label: '-5% SL', pct: -5, tone: 'text-red-300 border-red-500/35' },
                { label: '-2% Sup', pct: -2, tone: 'text-amber-300 border-amber-500/35' },
                { label: '+2% Tgt', pct: 2, tone: 'text-emerald-300 border-emerald-500/35' },
                { label: '+5% Brk', pct: 5, tone: 'text-pink-200 border-pink-400/40' },
              ].map((btn) => (
                <button
                  key={btn.label}
                  type="button"
                  onClick={() => applyQuickOffset(btn.pct)}
                  className={`py-1.5 rounded-lg bg-[#12121a] hover:bg-white/10 border ${btn.tone} text-[10px] font-extrabold transition cursor-pointer`}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>

          {/* Condition & Target Price */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-extrabold uppercase text-pink-200 mb-1">
                Trigger Condition
              </label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#050508] border border-pink-500/35 text-xs text-white font-bold focus:outline-none focus:border-orange-400"
              >
                <option value="ABOVE" className="bg-[#09090e]">
                  Price Rises Above (≥)
                </option>
                <option value="BELOW" className="bg-[#09090e]">
                  Price Drops Below (≤)
                </option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-extrabold uppercase text-pink-200 mb-1">
                Alarm Price (₹) *
              </label>
              <input
                type="number"
                step="0.05"
                required
                value={targetPrice}
                onChange={(e) => setTargetPrice(e.target.value)}
                placeholder="e.g. 165.50"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#050508] border border-pink-500/35 text-xs text-white font-extrabold focus:outline-none focus:border-orange-400"
              />
            </div>
          </div>

          {/* Custom Note */}
          <div>
            <label className="block text-[11px] font-extrabold uppercase text-pink-200 mb-1">
              Alarm Label / Setup Note
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Buy breakout above resistance"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#050508] border border-pink-500/35 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-orange-400"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-gradient-to-r from-orange-500 via-pink-500 to-amber-500 hover:brightness-110 text-white text-xs font-extrabold uppercase tracking-wider shadow-orange-glow flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <BellRing className="w-4 h-4" />
            Activate Price Alarm
          </button>
        </form>

        {/* RIGHT 7 COLS: Live Watchers List */}
        <div className="lg:col-span-7 space-y-3.5">
          {alerts.length === 0 ? (
            <div
              style={{ backgroundColor: '#09090e' }}
              className="bg-[#09090e] rounded-3xl p-12 border border-pink-500/25 text-center space-y-2.5"
            >
              <Sparkles className="w-9 h-9 text-orange-400 mx-auto" />
              <p className="text-base font-extrabold text-white">No Price Alarms Active Yet</p>
              <p className="text-xs text-gray-400 max-w-md mx-auto leading-relaxed">
                Set a breakout target or support alarm on the left—TradeArena will continuously watch live NSE & BSE prices and ring a chime the instant your level hits.
              </p>
            </div>
          ) : (
            alerts.map((alarm) => {
              const ticker = `${alarm.symbol}${alarm.exchange === 'BSE' ? '.BO' : '.NS'}`;
              const liveLtp = liveQuotes[ticker]?.price;
              const isTriggered = alarm.status === 'TRIGGERED';
              const isAbove = alarm.condition === 'ABOVE';

              const diffPct =
                typeof liveLtp === 'number' && liveLtp > 0
                  ? (((alarm.targetPrice - liveLtp) / liveLtp) * 100).toFixed(2)
                  : null;

              return (
                <div
                  key={alarm.id}
                  style={{ backgroundColor: '#09090e' }}
                  className={`card-3d rounded-2xl p-5 bg-[#09090e] border-2 transition-all space-y-3 shadow-lg ${
                    isTriggered
                      ? 'border-emerald-400 shadow-[0_0_25px_rgba(16,185,129,0.28)]'
                      : 'border-pink-500/30'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleOpenChart(alarm.symbol)}
                        className="text-lg font-extrabold text-white hover:text-orange-300 flex items-center gap-1 cursor-pointer"
                      >
                        {alarm.symbol}
                        <ArrowUpRight className="w-4 h-4 text-orange-400" />
                      </button>

                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border flex items-center gap-1 ${
                          isAbove
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                            : 'bg-red-500/15 text-red-300 border-red-500/35'
                        }`}
                      >
                        {isAbove ? (
                          <TrendingUp className="w-3 h-3" />
                        ) : (
                          <TrendingDown className="w-3 h-3" />
                        )}
                        {isAbove ? 'TARGET ≥' : 'STOP ≤'} ₹{alarm.targetPrice.toFixed(2)}
                      </span>

                      {isTriggered ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-500 text-black text-[10px] font-extrabold flex items-center gap-1 animate-pulse">
                          <CheckCircle2 className="w-3 h-3" /> TRIGGERED!
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full bg-orange-500/20 text-orange-300 border border-orange-400/35 text-[10px] font-extrabold">
                          WATCHING LIVE
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {isTriggered && (
                        <button
                          type="button"
                          onClick={() => handleRearmAlarm(alarm.id)}
                          className="p-1.5 rounded-lg bg-white/10 hover:bg-pink-500/25 text-pink-200 transition cursor-pointer"
                          title="Re-arm Alarm"
                        >
                          <RotateCcw className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteAlarm(alarm.id)}
                        className="p-1.5 rounded-lg bg-white/5 hover:bg-red-500/20 text-gray-400 hover:text-red-300 transition cursor-pointer"
                        title="Delete Alarm"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-2 border-t border-pink-500/15">
                    <span className="text-gray-300">{alarm.note}</span>

                    <div className="flex items-center gap-3 font-bold">
                      <span className="text-gray-400">
                        Live LTP:{' '}
                        <strong className="text-white">
                          {typeof liveLtp === 'number' ? `₹${liveLtp.toFixed(2)}` : 'Syncing...'}
                        </strong>
                      </span>
                      {diffPct !== null && !isTriggered && (
                        <span className="text-pink-300">
                          ({Number(diffPct) >= 0 ? '+' : ''}
                          {diffPct}% away)
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}