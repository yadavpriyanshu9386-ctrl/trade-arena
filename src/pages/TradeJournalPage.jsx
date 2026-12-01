import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  PlusCircle,
  Brain,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  Search,
  ArrowUpRight,
  Sparkles,
  Tag,
  ShieldCheck,
} from 'lucide-react';
import { useAuthWallet } from '../context/AuthWalletContext';

const JOURNAL_STORAGE_KEY = 'trade_arena_journal_entries_v1';

const SETUP_TYPES = [
  'EMA Breakout',
  'Support Bounce',
  '1-Month Swing',
  'Intraday 5m Scalp',
  '52W Low Reversal',
  'Volume Surge',
];

const MINDSET_TAGS = [
  { id: 'DISCIPLINED', label: 'Calm & Planned (GTT Set)', isMistake: false },
  { id: 'PATIENT', label: 'Waited for Confirmation', isMistake: false },
  { id: 'FOMO', label: 'FOMO Chased Green Candle', isMistake: true },
  { id: 'NO_SL', label: 'Skipped Stop-Loss', isMistake: true },
  { id: 'OVERTRADING', label: 'Overtraded / Revenge Trade', isMistake: true },
];

export default function TradeJournalPage({ onSelectSymbol }) {
  const { user, orders = [] } = useAuthWallet();
  const navigate = useNavigate();

  const storageKey = `${JOURNAL_STORAGE_KEY}_${user?.identifier || 'guest'}`;

  const [entries, setEntries] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  // Form states
  const [symbol, setSymbol] = useState('TATASTEEL');
  const [setupType, setSetupType] = useState(SETUP_TYPES[0]);
  const [mindsetId, setMindsetId] = useState('DISCIPLINED');
  const [outcomePnl, setOutcomePnl] = useState('');
  const [thesis, setThesis] = useState('');
  const [lesson, setLesson] = useState('');

  // Filter states
  const [search, setSearch] = useState('');
  const [filterTab, setFilterTab] = useState('ALL'); // 'ALL' | 'DISCIPLINED' | 'MISTAKES'

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(entries));
  }, [entries, storageKey]);

  // Recent unique traded symbols from order history for 1-click auto-fill
  const recentOrderSymbols = useMemo(() => {
    const seen = new Set();
    const list = [];
    (orders || []).forEach((o) => {
      if (o.symbol && !seen.has(o.symbol)) {
        seen.add(o.symbol);
        list.push(o);
      }
    });
    return list.slice(0, 6);
  }, [orders]);

  // Discipline & Psychology Stats
  const analytics = useMemo(() => {
    const total = entries.length;
    if (total === 0) {
      return { total: 0, disciplineScore: 100, mistakeCount: 0, topMistake: 'None Yet' };
    }

    const mistakes = entries.filter((e) => e.isMistake);
    const disciplinedCount = total - mistakes.length;
    const disciplineScore = Math.round((disciplinedCount / total) * 100);

    const freq = {};
    mistakes.forEach((m) => {
      freq[m.mindsetLabel] = (freq[m.mindsetLabel] || 0) + 1;
    });
    const topMistake =
      Object.entries(freq).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Zero Repeat Mistakes';

    return {
      total,
      disciplineScore,
      mistakeCount: mistakes.length,
      topMistake,
    };
  }, [entries]);

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((item) => {
      const matchesQuery =
        !q ||
        item.symbol.toLowerCase().includes(q) ||
        item.setupType.toLowerCase().includes(q) ||
        item.thesis.toLowerCase().includes(q) ||
        item.lesson.toLowerCase().includes(q);
      if (!matchesQuery) return false;
      if (filterTab === 'DISCIPLINED') return !item.isMistake;
      if (filterTab === 'MISTAKES') return item.isMistake;
      return true;
    });
  }, [entries, search, filterTab]);

  function handleAddEntry(e) {
    e.preventDefault();
    const cleanSym = symbol.trim().toUpperCase();
    if (!cleanSym || !thesis.trim()) return;

    const mindsetObj = MINDSET_TAGS.find((m) => m.id === mindsetId) || MINDSET_TAGS[0];
    const parsedPnl = outcomePnl !== '' ? Number(outcomePnl) : null;

    const newLog = {
      id: `JRN_${Date.now()}`,
      symbol: cleanSym,
      setupType,
      mindsetId: mindsetObj.id,
      mindsetLabel: mindsetObj.label,
      isMistake: mindsetObj.isMistake,
      pnl: Number.isFinite(parsedPnl) ? parsedPnl : null,
      thesis: thesis.trim(),
      lesson: lesson.trim() || 'Followed position sizing and GTT rules.',
      createdAt: new Date().toISOString(),
    };

    setEntries((prev) => [newLog, ...prev]);
    setThesis('');
    setLesson('');
    setOutcomePnl('');
  }

  function handleDeleteEntry(id) {
    setEntries((prev) => prev.filter((item) => item.id !== id));
  }

  function handleQuickFillOrder(ord) {
    setSymbol(ord.symbol);
    if (typeof ord.realized_pnl === 'number') {
      setOutcomePnl(String(ord.realized_pnl));
    }
  }

  function openChart(sym) {
    if (onSelectSymbol) onSelectSymbol(sym);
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
            <Brain className="w-3.5 h-3.5 text-orange-400" />
            Trading Psychology & Discipline Logbook
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold text-gradient-subtle">
            Personal <span className="text-gradient-primary">Trade Journal</span>
          </h2>
          <p className="text-xs md:text-sm text-gray-300">
            Record why you entered, whether you respected your{' '}
            <span className="highlight-badge">GTT Stop-Loss</span>, and eliminate emotional FOMO trades.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-2.5 rounded-2xl bg-[#050508] border border-emerald-500/35 text-right">
            <p className="text-[10px] uppercase text-gray-400 font-bold">Discipline Score</p>
            <p className="text-xl font-extrabold text-emerald-400">
              {analytics.disciplineScore}%
            </p>
          </div>
        </div>
      </div>

      {/* 3 Psychology Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div
          style={{ backgroundColor: '#09090e' }}
          className="card-3d bg-[#09090e] p-4 rounded-2xl border border-pink-500/30 flex items-center justify-between"
        >
          <div>
            <p className="text-[11px] text-gray-400 font-bold">Total Journal Logs</p>
            <p className="text-2xl font-extrabold text-white mt-0.5">{analytics.total}</p>
          </div>
          <BookOpen className="w-6 h-6 text-pink-400" />
        </div>

        <div
          style={{ backgroundColor: '#09090e' }}
          className="card-3d bg-[#09090e] p-4 rounded-2xl border border-pink-500/30 flex items-center justify-between"
        >
          <div>
            <p className="text-[11px] text-gray-400 font-bold">Emotional / FOMO Mistakes</p>
            <p className="text-2xl font-extrabold text-amber-300 mt-0.5">
              {analytics.mistakeCount}
            </p>
          </div>
          <AlertTriangle className="w-6 h-6 text-amber-400" />
        </div>

        <div
          style={{ backgroundColor: '#09090e' }}
          className="card-3d bg-[#09090e] p-4 rounded-2xl border border-pink-500/30 flex items-center justify-between"
        >
          <div className="min-w-0 pr-2">
            <p className="text-[11px] text-gray-400 font-bold">Primary Habit Focus</p>
            <p className="text-sm font-extrabold text-gradient-subtle truncate mt-1">
              {analytics.topMistake}
            </p>
          </div>
          <ShieldCheck className="w-6 h-6 text-emerald-400 shrink-0" />
        </div>
      </div>

      {/* Main Grid: New Journal Entry Form (5 Cols) + Logged Entries Feed (7 Cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT: Add Journal Entry Form */}
        <form
          onSubmit={handleAddEntry}
          style={{ backgroundColor: '#09090e' }}
          className="lg:col-span-5 bg-[#09090e] rounded-3xl p-6 border border-pink-400/35 space-y-4 h-fit shadow-xl"
        >
          <h3 className="text-base font-extrabold text-gradient-subtle flex items-center gap-2">
            <PlusCircle className="w-4 h-4 text-orange-400" />
            Log New Trade Setup & Lesson
          </h3>

          {/* Quick-fill from recent orders */}
          {recentOrderSymbols.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[10px] uppercase tracking-wider text-gray-400 font-bold">
                Quick-Fill From Recent Orders:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {recentOrderSymbols.map((ord, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleQuickFillOrder(ord)}
                    className="px-2.5 py-1 rounded-lg bg-[#14141d] hover:bg-pink-500/20 border border-pink-500/30 text-[11px] font-extrabold text-pink-200 cursor-pointer transition"
                  >
                    {ord.symbol}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-extrabold uppercase text-pink-200 mb-1">
                Stock Symbol
              </label>
              <input
                type="text"
                required
                value={symbol}
                onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                placeholder="e.g. TATASTEEL"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#050508] border border-pink-500/35 text-xs text-white font-extrabold focus:outline-none focus:border-orange-400"
              />
            </div>

            <div>
              <label className="block text-[11px] font-extrabold uppercase text-pink-200 mb-1">
                Realized P&L (₹ Optional)
              </label>
              <input
                type="number"
                step="any"
                value={outcomePnl}
                onChange={(e) => setOutcomePnl(e.target.value)}
                placeholder="e.g. 1450 or -420"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#050508] border border-pink-500/35 text-xs text-white font-bold focus:outline-none focus:border-orange-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-extrabold uppercase text-pink-200 mb-1">
              Technical Setup Strategy
            </label>
            <select
              value={setupType}
              onChange={(e) => setSetupType(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#050508] border border-pink-500/35 text-xs text-white font-bold focus:outline-none focus:border-orange-400"
            >
              {SETUP_TYPES.map((st) => (
                <option key={st} value={st} className="bg-[#09090e]">
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-extrabold uppercase text-pink-200 mb-1">
              Execution Mindset & Discipline Tag
            </label>
            <select
              value={mindsetId}
              onChange={(e) => setMindsetId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#050508] border border-pink-500/35 text-xs text-white font-bold focus:outline-none focus:border-orange-400"
            >
              {MINDSET_TAGS.map((m) => (
                <option key={m.id} value={m.id} className="bg-[#09090e]">
                  {m.isMistake ? '⚠️ ' : '✅ '}
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-extrabold uppercase text-pink-200 mb-1">
              Entry Reason & Chart Observation *
            </label>
            <textarea
              rows={3}
              required
              value={thesis}
              onChange={(e) => setThesis(e.target.value)}
              placeholder="e.g. Entered after 5m breakout above 20-EMA with volume confirmation and GTT SL below support..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#050508] border border-pink-500/35 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-orange-400"
            />
          </div>

          <div>
            <label className="block text-[11px] font-extrabold uppercase text-pink-200 mb-1">
              Key Takeaway / Improvement Rule
            </label>
            <input
              type="text"
              value={lesson}
              onChange={(e) => setLesson(e.target.value)}
              placeholder="e.g. Never move stop-loss wider during market hours"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#050508] border border-pink-500/35 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-orange-400"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-gradient-to-r from-orange-500 via-pink-500 to-amber-500 hover:brightness-110 text-white text-xs font-extrabold uppercase tracking-wider shadow-orange-glow transition cursor-pointer"
          >
            Save to Trade Journal
          </button>
        </form>

        {/* RIGHT: Searchable Journal History */}
        <div className="lg:col-span-7 space-y-4">
          <div
            style={{ backgroundColor: '#09090e' }}
            className="bg-[#09090e] rounded-2xl p-4 border border-pink-500/30 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-center rounded-xl bg-[#050508] border border-pink-500/35 px-3 py-2 flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-orange-400 mr-2 shrink-0" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search notes, setups, or stock..."
                className="w-full bg-transparent text-xs text-white font-semibold placeholder-gray-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5">
              {[
                { id: 'ALL', label: `All (${entries.length})` },
                { id: 'DISCIPLINED', label: 'Disciplined' },
                { id: 'MISTAKES', label: 'Mistakes' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterTab(tab.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                    filterTab === tab.id
                      ? 'bg-gradient-to-r from-orange-500 to-pink-500 text-white'
                      : 'bg-[#12121a] text-gray-300 border border-pink-500/20'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredEntries.length === 0 ? (
            <div
              style={{ backgroundColor: '#09090e' }}
              className="bg-[#09090e] rounded-3xl p-10 border border-pink-500/25 text-center space-y-2"
            >
              <Sparkles className="w-8 h-8 text-orange-400 mx-auto" />
              <p className="text-sm font-extrabold text-white">No Journal Entries Yet</p>
              <p className="text-xs text-gray-400 max-w-md mx-auto">
                Log your first trade setup on the left to start tracking your discipline score and recurring chart patterns.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {filteredEntries.map((item) => (
                <div
                  key={item.id}
                  style={{ backgroundColor: '#09090e' }}
                  className="card-3d bg-[#09090e] rounded-2xl p-5 border border-pink-500/30 space-y-3 shadow-lg"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openChart(item.symbol)}
                        className="text-base font-extrabold text-white hover:text-orange-300 flex items-center gap-1 cursor-pointer"
                      >
                        {item.symbol}
                        <ArrowUpRight className="w-4 h-4 text-orange-400" />
                      </button>

                      <span className="px-2.5 py-0.5 rounded-full bg-pink-500/15 border border-pink-400/30 text-[10px] font-extrabold text-pink-200 flex items-center gap-1">
                        <Tag className="w-3 h-3 text-orange-400" />
                        {item.setupType}
                      </span>

                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border flex items-center gap-1 ${
                          item.isMistake
                            ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                            : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                        }`}
                      >
                        {item.isMistake ? (
                          <AlertTriangle className="w-3 h-3" />
                        ) : (
                          <CheckCircle2 className="w-3 h-3" />
                        )}
                        {item.mindsetLabel}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      {item.pnl !== null && (
                        <span
                          className={`text-xs font-extrabold ${
                            item.pnl >= 0 ? 'text-emerald-400' : 'text-red-400'
                          }`}
                        >
                          {item.pnl >= 0 ? '+' : '-'}₹{Math.abs(item.pnl).toFixed(2)}
                        </span>
                      )}

                      <span className="text-[10px] text-gray-400 font-mono">
                        {new Date(item.createdAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                        })}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleDeleteEntry(item.id)}
                        className="text-gray-500 hover:text-red-400 transition cursor-pointer"
                        title="Delete Entry"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-gray-200 leading-relaxed">{item.thesis}</p>

                  <div className="p-2.5 rounded-xl bg-[#050508] border border-pink-500/20 text-[11px] text-pink-200">
                    <strong className="text-orange-300">Lesson Rule:</strong> {item.lesson}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}