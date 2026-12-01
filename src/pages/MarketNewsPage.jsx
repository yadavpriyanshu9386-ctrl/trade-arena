import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Newspaper,
  Radio,
  Flame,
  TrendingUp,
  TrendingDown,
  Zap,
  ExternalLink,
  ArrowUpRight,
  Clock,
  Sparkles,
  RefreshCw,
  Target,
} from 'lucide-react';
import { NSE_STOCKS } from '../utils/nseStocksList';

export default function MarketNewsPage({ onSelectSymbol }) {
  const navigate = useNavigate();

  const [newsList, setNewsList] = useState([]);
  const [screener, setScreener] = useState({
    gainers: [],
    losers: [],
    intraday: [],
    momentum: [],
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('ALL'); // 'ALL' | 'HIGHLIGHTS' | 'HEADLINES'
  const [lastUpdated, setLastUpdated] = useState('');

  async function loadMarketPulse() {
    setLoading(true);
    try {
      const [newsRes, screenerRes] = await Promise.all([
        fetch('/api/market/news'),
        fetch('/api/market/screener'),
      ]);

      if (newsRes.ok) {
        const newsJson = await newsRes.json();
        if (Array.isArray(newsJson.news)) {
          setNewsList(newsJson.news);
        }
      }

      if (screenerRes.ok) {
        const scrJson = await screenerRes.json();
        if (scrJson?.gainers) {
          setScreener(scrJson);
        }
      }

      setLastUpdated(
        new Date().toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    } catch {
      // Retain previous snapshot on network drop
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadMarketPulse();
    const timer = setInterval(loadMarketPulse, 30000);
    return () => clearInterval(timer);
  }, []);

  // Build Tomorrow's Highlight Watchlist dynamically from live market momentum
  const tomorrowSpotlights = useMemo(() => {
    const cards = [];

    // Top 3 Bullish Continuation Candidates
    (screener.gainers || []).slice(0, 3).forEach((s) => {
      const meta = NSE_STOCKS.find((item) => item.symbol === s.symbol);
      cards.push({
        symbol: s.symbol,
        name: meta?.name || `${s.symbol} Limited`,
        sector: meta?.sector || 'NSE Equity',
        price: s.price,
        changePct: s.changePct,
        tag: 'BULLISH MOMENTUM',
        tagTone: 'emerald',
        outlook: `Strong closing surge (+${s.changePct}%). Watch for follow-through breakout above today's high in tomorrow's 9:15 AM opening session.`,
      });
    });

    // Top 3 Oversold Reversal / Support Bounce Watch
    (screener.losers || []).slice(0, 3).forEach((s) => {
      const meta = NSE_STOCKS.find((item) => item.symbol === s.symbol);
      cards.push({
        symbol: s.symbol,
        name: meta?.name || `${s.symbol} Limited`,
        sector: meta?.sector || 'NSE Equity',
        price: s.price,
        changePct: s.changePct,
        tag: 'REVERSAL WATCH',
        tagTone: 'amber',
        outlook: `Sharp pullback (${s.changePct}%). Potential value-buying bounce if 5m opening candle holds above support with strict GTT SL.`,
      });
    });

    // Top 3 High-Volume Intraday Focus Stocks
    (screener.momentum || []).slice(0, 3).forEach((s) => {
      if (cards.some((c) => c.symbol === s.symbol)) return;
      const meta = NSE_STOCKS.find((item) => item.symbol === s.symbol);
      cards.push({
        symbol: s.symbol,
        name: meta?.name || `${s.symbol} Limited`,
        sector: meta?.sector || 'NSE Equity',
        price: s.price,
        changePct: s.changePct,
        tag: 'HIGH VOLUME FOCUS',
        tagTone: 'pink',
        outlook: `Heavy institutional volume activity. High liquidity makes it a top candidate for MIS 5x intraday scalping tomorrow.`,
      });
    });

    return cards.slice(0, 8);
  }, [screener]);

  // Overall Market Breadth Sentiment
  const marketMood = useMemo(() => {
    const avgGainer =
      (screener.gainers || []).slice(0, 5).reduce((a, b) => a + b.changePct, 0) / 5 || 0;
    const avgLoser =
      (screener.losers || []).slice(0, 5).reduce((a, b) => a + b.changePct, 0) / 5 || 0;
    const netBias = Number((avgGainer + avgLoser).toFixed(2));

    if (netBias > 0.6) {
      return {
        label: 'BULLISH RISK-ON',
        summary: 'Broad buying across momentum leaders; breakout setups favored for next session.',
        tone: 'text-emerald-400 border-emerald-500/40 bg-emerald-500/15',
      };
    }
    if (netBias < -0.6) {
      return {
        label: 'CAUTIOUS / VOLATILE',
        summary: 'Profit booking visible in heavyweights; keep tight GTT stop-losses on swing entries.',
        tone: 'text-red-400 border-red-500/40 bg-red-500/15',
      };
    }
    return {
      label: 'STOCK-SPECIFIC ACTION',
      summary: 'Mixed index cues; high-volume sector movers offering best intraday & swing setups.',
      tone: 'text-amber-300 border-amber-500/40 bg-amber-500/15',
    };
  }, [screener]);

  function openChart(symbol) {
    if (onSelectSymbol) onSelectSymbol(symbol);
    navigate('/arena');
  }

  return (
    <div className="space-y-6 page-transition">
      {/* Top Header Banner */}
      <div
        style={{ backgroundColor: '#09090e' }}
        className="card-3d bg-[#09090e] rounded-3xl p-6 border border-pink-400/35 flex flex-wrap items-center justify-between gap-4 shadow-xl"
      >
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pink-500/15 border border-pink-400/35 text-[11px] font-extrabold text-pink-200">
            <Radio className={`w-3.5 h-3.5 text-emerald-400 ${loading ? 'animate-spin' : 'animate-pulse'}`} />
            Live Market Pulse & Next-Session Radar {lastUpdated ? `• Synced ${lastUpdated}` : ''}
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold text-gradient-subtle">
            Live Market News <span className="text-gradient-primary">& Tomorrow's Spotlight</span>
          </h2>
          <p className="text-xs md:text-sm text-gray-300">
            Real-time NSE/BSE headlines plus live momentum screening of{' '}
            <span className="highlight-badge">High-Probability Stocks</span> to watch in the next market session.
          </p>
        </div>

        <button
          type="button"
          onClick={loadMarketPulse}
          disabled={loading}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-pink-500 hover:brightness-110 text-white text-xs font-extrabold uppercase tracking-wider shadow-orange-glow flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh Live Pulse
        </button>
      </div>

      {/* Live Session Mood + Tab Filter Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div
          style={{ backgroundColor: '#09090e' }}
          className="lg:col-span-8 bg-[#09090e] rounded-2xl p-4 border border-pink-500/30 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3">
            <span className={`px-3 py-1 rounded-full border text-xs font-extrabold ${marketMood.tone}`}>
              {marketMood.label}
            </span>
            <p className="text-xs text-gray-300 font-semibold">{marketMood.summary}</p>
          </div>
        </div>

        <div
          style={{ backgroundColor: '#09090e' }}
          className="lg:col-span-4 bg-[#09090e] rounded-2xl p-2 border border-pink-500/30 flex items-center justify-between gap-1.5"
        >
          {[
            { id: 'ALL', label: 'All Pulse' },
            { id: 'HIGHLIGHTS', label: 'Tomorrow Radar' },
            { id: 'HEADLINES', label: 'Live News' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-gradient-to-r from-orange-500 to-pink-500 text-white shadow-orange-glow'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* SECTION 1: TOMORROW'S HIGHLIGHT STOCKS & ACTIONABLE OUTLOOK */}
      {(activeTab === 'ALL' || activeTab === 'HIGHLIGHTS') && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-extrabold text-gradient-subtle flex items-center gap-2">
              <Target className="w-5 h-5 text-orange-400" />
              Stocks in Spotlight for Next Session (Live Screener Outlook)
            </h3>
            <span className="text-[11px] text-pink-300 font-bold">
              Click any stock to launch 5m Chart
            </span>
          </div>

          {tomorrowSpotlights.length === 0 ? (
            <div
              style={{ backgroundColor: '#09090e' }}
              className="bg-[#09090e] rounded-2xl p-8 border border-pink-500/25 text-center text-xs font-bold text-pink-300 animate-pulse"
            >
              Scanning live NSE momentum & volume leaders for tomorrow's watchlist...
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {tomorrowSpotlights.map((item) => {
                const isPositive = item.changePct >= 0;
                const badgeStyle =
                  item.tagTone === 'emerald'
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                    : item.tagTone === 'amber'
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                    : 'bg-pink-500/15 text-pink-200 border-pink-400/35';

                return (
                  <div
                    key={item.symbol}
                    style={{ backgroundColor: '#09090e' }}
                    className="card-3d bg-[#09090e] rounded-2xl p-5 border border-pink-500/30 hover:border-orange-400 flex flex-col justify-between space-y-3 shadow-lg transition-all"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-base font-extrabold text-white">{item.symbol}</span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${badgeStyle}`}>
                            {item.tag}
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-400 mt-0.5">
                          {item.name} • {item.sector}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="text-base font-extrabold text-gradient-subtle">
                          ₹{Number(item.price).toFixed(2)}
                        </p>
                        <p
                          className={`text-xs font-extrabold flex items-center justify-end gap-0.5 ${
                            isPositive ? 'text-emerald-400' : 'text-red-400'
                          }`}
                        >
                          {isPositive ? (
                            <TrendingUp className="w-3 h-3" />
                          ) : (
                            <TrendingDown className="w-3 h-3" />
                          )}
                          {isPositive ? '+' : ''}
                          {item.changePct.toFixed(2)}%
                        </p>
                      </div>
                    </div>

                    <p className="text-xs text-gray-300 leading-relaxed bg-[#050508] p-3 rounded-xl border border-pink-500/15">
                      <Sparkles className="w-3.5 h-3.5 text-orange-400 inline mr-1.5" />
                      {item.outlook}
                    </p>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => openChart(item.symbol)}
                        className="px-3.5 py-1.5 rounded-xl bg-orange-500/15 hover:bg-orange-500 text-orange-300 hover:text-white border border-orange-400/40 text-[11px] font-extrabold flex items-center gap-1 transition cursor-pointer"
                      >
                        Analyze & Trade {item.symbol}
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SECTION 2: LIVE MARKET HEADLINES & BREAKING NEWS FEED */}
      {(activeTab === 'ALL' || activeTab === 'HEADLINES') && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-extrabold text-gradient-subtle flex items-center gap-2">
              <Newspaper className="w-5 h-5 text-pink-400" />
              Breaking Indian Equity & Global Market Headlines
            </h3>
            <span className="text-[11px] text-gray-400 font-bold">
              {newsList.length} Live Stories
            </span>
          </div>

          {newsList.length === 0 ? (
            <div
              style={{ backgroundColor: '#09090e' }}
              className="bg-[#09090e] rounded-2xl p-8 border border-pink-500/25 text-center text-xs text-gray-400"
            >
              {loading
                ? 'Fetching live NSE/BSE news headlines...'
                : 'No live headlines returned right now. Click Refresh Live Pulse above.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {newsList.map((item) => (
                <div
                  key={item.id}
                  style={{ backgroundColor: '#09090e' }}
                  className="card-3d bg-[#09090e] rounded-2xl p-5 border border-pink-500/25 hover:border-pink-400/60 flex flex-col justify-between space-y-3 shadow-lg"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="px-2.5 py-0.5 rounded bg-pink-500/15 text-pink-300 border border-pink-400/30 font-extrabold">
                        {item.publisher}
                      </span>
                      <span className="text-gray-400 flex items-center gap-1 font-mono">
                        <Clock className="w-3 h-3 text-orange-400" />
                        {new Date(item.publishedAt).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>

                    <a
                      href={item.link}
                      target="_blank"
                      rel="noreferrer"
                      className="block text-sm font-extrabold text-white hover:text-orange-300 transition leading-snug"
                    >
                      {item.title}
                    </a>
                  </div>

                  <div className="pt-2 border-t border-pink-500/15 flex items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {item.relatedTickers.map((sym) => (
                        <button
                          key={sym}
                          type="button"
                          onClick={() => openChart(sym)}
                          className="px-2 py-0.5 rounded bg-[#151520] hover:bg-orange-500/25 border border-pink-500/30 text-[10px] font-extrabold text-orange-300 cursor-pointer transition"
                        >
                          {sym} →
                        </button>
                      ))}
                    </div>

                    <a
                      href={item.link}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[11px] font-bold text-pink-300 hover:text-white flex items-center gap-1 shrink-0"
                    >
                      Read <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}