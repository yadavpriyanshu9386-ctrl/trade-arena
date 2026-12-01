import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Radio,
  Clock,
  Lock,
  TrendingUp,
  TrendingDown,
  Zap,
  Award,
  Crown,
  Flame,
  History,
  ArrowLeft,
  Info,
  ArrowUpRight,
  Sparkles,
  ChevronDown,
} from 'lucide-react';
import { NSE_STOCKS } from '../utils/nseStocksList';
import { useStockData, getIndianMarketStatus } from '../hooks/useStockData';
import { useGttMonitor } from '../hooks/useGttMonitor';
import { useAuthWallet } from '../context/AuthWalletContext';
import CandlestickChart from '../components/trading/CandlestickChart';
import OrderPanel from '../components/trading/OrderPanel';
import HoldingsTable from '../components/portfolio/HoldingsTable';
import MistakeTipCard from '../components/portfolio/MistakeTipCard';
import StockDetailsModal from '../components/trading/StockDetailsModal';

const RECENT_VISITED_KEY = 'trade_arena_recent_top20_v1';

const TIMEFRAMES = [
  { id: '1m', label: '1m' },
  { id: '5m', label: '5m' },
  { id: '10m', label: '10m' },
  { id: '30m', label: '30m' },
  { id: '1h', label: '1h' },
  { id: '1d', label: '1D' },
];

// 7 Market Discovery Categories (1st = User's Recently Visited Top 20 + 6 Real-Time Live Screener Buckets)
const MARKET_CATEGORIES = [
  {
    id: 'RECENT',
    title: 'Recently Visited (Top 20)',
    subtitle: 'Your last 20 explored NSE & BSE shares with live prices',
    badge: 'YOUR HISTORY',
    icon: History,
  },
  {
    id: 'GAINERS',
    title: 'Top Gainers (Top 20)',
    subtitle: 'Live NSE stocks with highest real-time % surge today',
    badge: 'LIVE BULLISH',
    icon: TrendingUp,
  },
  {
    id: 'LOSERS',
    title: 'Top Losers (Top 20)',
    subtitle: 'Live NSE stocks with deepest real-time % pullback today',
    badge: 'LIVE PULLBACK',
    icon: TrendingDown,
  },
  {
    id: 'INTRADAY',
    title: 'Top Intraday MIS 5x (Top 20)',
    subtitle: 'Highest live intraday volatility movers for 9:15–3:30 sessions',
    badge: '5X LEVERAGE',
    icon: Zap,
  },
  {
    id: 'RECOMMENDED',
    title: 'Recommended Stocks (Top 20)',
    subtitle: 'High-liquidity positive setups curated from live market data',
    badge: 'TOP PICKS',
    icon: Award,
  },
  {
    id: 'TOP_SHARES',
    title: 'Top Nifty Heavyweights (Top 20)',
    subtitle: 'India’s largest market-cap blue-chip leaders',
    badge: 'BLUE-CHIP',
    icon: Crown,
  },
  {
    id: 'HIGH_BETA',
    title: 'High-Volume Movers (Top 20)',
    subtitle: 'Most actively traded NSE equities by live volume',
    badge: 'HIGH VOLUME',
    icon: Flame,
  },
];

// Sub-View: Active Stock Chart (Pro Multi-Timeframe + Line/Candle + Indicators + ₹/%) + Order Terminal
function ActiveStockWorkspace({ symbol, onBack, onSelectSymbol }) {
  const [timeframe, setTimeframe] = useState('5m'); // Default 5-minute candles
  const [chartType, setChartType] = useState('CANDLE'); // 'CANDLE' | 'LINE'
  const [priceMode, setPriceMode] = useState('RUPEES'); // 'RUPEES' | 'PERCENT'
  const [indicators, setIndicators] = useState({
    ema20: true,
    ema50: false,
    bb: false,
    volume: true,
  });

  const [previewLevels, setPreviewLevels] = useState({ stopLoss: null, targetPrice: null });
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  const {
    stockInfo,
    candles,
    livePrice,
    prevClose,
    priceChange,
    percentChange,
    marketStatus,
    stockMetrics,
    loadingChart,
  } = useStockData(symbol, timeframe);

  const { holdings } = useAuthWallet();
  const activeHolding = holdings.find((h) => h.symbol === symbol);

  useGttMonitor(symbol, livePrice);

  const handlePreviewLevels = useCallback((levels) => {
    setPreviewLevels(levels);
  }, []);

  function toggleIndicator(key) {
    setIndicators((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  return (
    <div className="space-y-6 page-transition">
      {/* Top Action Header */}
      <div
        style={{ backgroundColor: '#09090e' }}
        className="bg-[#09090e] rounded-2xl p-4 md:p-5 border border-pink-400/35 flex flex-wrap items-center justify-between gap-4 shadow-xl"
      >
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#12121a] hover:bg-pink-500/20 border border-pink-500/40 text-xs font-extrabold text-pink-200 transition-all hover:-translate-x-1 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-orange-400" />
            All Categories
          </button>

          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl md:text-2xl font-extrabold text-gradient-subtle tracking-wide">
                {symbol}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-pink-500/20 text-pink-300 text-[11px] font-extrabold border border-pink-400/30">
                {stockInfo.exchange} • {stockInfo.sector}
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-0.5">{stockInfo.name}</p>
          </div>

          <div className="pl-4 border-l border-pink-500/25">
            <p className="text-2xl font-extrabold text-gradient-primary">₹{livePrice.toFixed(2)}</p>
            <p
              className={`text-xs font-extrabold ${
                priceChange >= 0 ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {priceChange >= 0 ? '+' : ''}
              {priceChange} ({percentChange}%)
            </p>
          </div>
        </div>

        {/* Single Stock Details Button */}
        <div>
          <button
            type="button"
            onClick={() => setShowDetailsModal(true)}
            className="relative z-10 cursor-pointer px-5 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-orange-500 hover:brightness-110 text-white text-xs font-extrabold uppercase tracking-wider shadow-orange-glow flex items-center gap-2 transition-all hover:scale-105 active:scale-95"
          >
            <Info className="w-4 h-4" />
            Stock Details
          </button>
        </div>
      </div>

      {/* Main Grid: Pro Chart Terminal (7 Cols) + Order Panel (5 Cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div
          style={{ backgroundColor: '#09090e' }}
          className="lg:col-span-7 bg-[#09090e] rounded-2xl p-4 border border-pink-400/30 shadow-pink-glow flex flex-col justify-between space-y-3"
        >
          {/* ROW 1: Timeframe Selector (1m, 5m Default, 10m, 30m, 1h, 1D) + Chart Type + ₹/% Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-pink-500/20">
            {/* Timeframes */}
            <div className="flex items-center gap-1 bg-[#050508] p-1 rounded-xl border border-pink-500/25">
              {TIMEFRAMES.map((tf) => (
                <button
                  key={tf.id}
                  type="button"
                  onClick={() => setTimeframe(tf.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition-all cursor-pointer ${
                    timeframe === tf.id
                      ? 'bg-gradient-to-r from-orange-500 to-pink-500 text-white shadow-orange-glow'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {tf.label}
                </button>
              ))}
            </div>

            {/* Chart Type (Candles vs Line) & Right-Axis (₹ vs %) */}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 bg-[#050508] p-1 rounded-xl border border-pink-500/25">
                <button
                  type="button"
                  onClick={() => setChartType('CANDLE')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition-all cursor-pointer ${
                    chartType === 'CANDLE'
                      ? 'bg-pink-500/25 text-pink-200 border border-pink-400/40'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  Candles
                </button>
                <button
                  type="button"
                  onClick={() => setChartType('LINE')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition-all cursor-pointer ${
                    chartType === 'LINE'
                      ? 'bg-orange-500/25 text-orange-200 border border-orange-400/40'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  Line Graph
                </button>
              </div>

              {/* Right Axis Price Mode: ₹ Rupees vs % Percentage */}
              <div className="flex items-center gap-1 bg-[#050508] p-1 rounded-xl border border-pink-500/25">
                <button
                  type="button"
                  onClick={() => setPriceMode('RUPEES')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition-all cursor-pointer ${
                    priceMode === 'RUPEES'
                      ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  ₹ INR
                </button>
                <button
                  type="button"
                  onClick={() => setPriceMode('PERCENT')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition-all cursor-pointer ${
                    priceMode === 'PERCENT'
                      ? 'bg-amber-500/25 text-amber-300 border border-amber-400/40'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  % Scale
                </button>
              </div>
            </div>
          </div>

          {/* ROW 2: Technical Indicators Bar (EMA 20, EMA 50, Bollinger Bands, Volume) */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-gray-400 font-extrabold uppercase tracking-wider mr-1">
                Indicators:
              </span>

              <button
                type="button"
                onClick={() => toggleIndicator('ema20')}
                className={`px-2.5 py-1 rounded-lg font-extrabold border transition cursor-pointer ${
                  indicators.ema20
                    ? 'bg-pink-500/20 text-pink-300 border-pink-400/50'
                    : 'bg-[#050508] text-gray-500 border-white/10'
                }`}
              >
                EMA 20
              </button>

              <button
                type="button"
                onClick={() => toggleIndicator('ema50')}
                className={`px-2.5 py-1 rounded-lg font-extrabold border transition cursor-pointer ${
                  indicators.ema50
                    ? 'bg-sky-500/20 text-sky-300 border-sky-400/50'
                    : 'bg-[#050508] text-gray-500 border-white/10'
                }`}
              >
                EMA 50
              </button>

              <button
                type="button"
                onClick={() => toggleIndicator('bb')}
                className={`px-2.5 py-1 rounded-lg font-extrabold border transition cursor-pointer ${
                  indicators.bb
                    ? 'bg-amber-500/20 text-amber-300 border-amber-400/50'
                    : 'bg-[#050508] text-gray-500 border-white/10'
                }`}
              >
                Bollinger (20,2)
              </button>

              <button
                type="button"
                onClick={() => toggleIndicator('volume')}
                className={`px-2.5 py-1 rounded-lg font-extrabold border transition cursor-pointer ${
                  indicators.volume
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50'
                    : 'bg-[#050508] text-gray-500 border-white/10'
                }`}
              >
                Volume
              </button>
            </div>

            <div className="flex items-center gap-2.5 text-[10px] text-gray-400 font-bold">
              <span className="flex items-center gap-1">
                <span className="w-2 h-0.5 bg-pink-400 inline-block" /> Buy
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-0.5 bg-red-500 inline-block" /> SL
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-0.5 bg-orange-500 inline-block" /> Target
              </span>
            </div>
          </div>

          {/* Interactive Chart Canvas */}
          {loadingChart && candles.length === 0 ? (
            <div className="w-full h-[410px] rounded-xl bg-[#070709] border border-pink-500/20 flex items-center justify-center text-xs font-extrabold text-pink-300 animate-pulse">
              Loading Real {timeframe.toUpperCase()} {symbol} Chart & Indicators...
            </div>
          ) : (
            <CandlestickChart
              candles={candles}
              chartType={chartType}
              priceMode={priceMode}
              indicators={indicators}
              entryPrice={activeHolding?.avg_buy_price}
              stopLoss={activeHolding?.stop_loss || previewLevels.stopLoss}
              targetPrice={activeHolding?.target_price || previewLevels.targetPrice}
            />
          )}

          {/* Live IST Digital Clock & Market Status Footer */}
          <div className="pt-2.5 border-t border-pink-500/20 flex flex-wrap items-center justify-between gap-3 px-1 text-xs">
            <div className="flex items-center gap-2 text-pink-100 font-mono font-bold">
              <Clock className="w-4 h-4 text-orange-400" />
              <span>{marketStatus.formattedDay}</span>
              <span className="text-pink-400">•</span>
              <span className="text-white tracking-wider">{marketStatus.formattedTime} IST</span>
            </div>

            <div>
              {marketStatus.session === 'LIVE' ? (
                <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 font-extrabold text-[11px]">
                  <Radio className="w-3.5 h-3.5 animate-pulse" />
                  LIVE MARKET OPEN ({stockInfo.exchange})
                </span>
              ) : marketStatus.session === 'PRE_OPEN' ? (
                <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/40 font-extrabold text-[11px]">
                  <Radio className="w-3.5 h-3.5 animate-pulse" />
                  PRE-OPEN SESSION (9:00 – 9:15 AM)
                </span>
              ) : (
                <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/15 text-red-300 border border-red-500/40 font-extrabold text-[11px]">
                  <Lock className="w-3.5 h-3.5" />
                  MARKET CLOSED • LAST CLOSING PRICE
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <OrderPanel
            symbol={symbol}
            livePrice={livePrice}
            onPreviewLevels={handlePreviewLevels}
          />
        </div>
      </div>

      {/* Active Open Holdings Table */}
      <HoldingsTable
        currentSymbol={symbol}
        currentLivePrice={livePrice}
        onSelectStock={onSelectSymbol}
      />

      {/* Portal Stock Details Modal */}
      <StockDetailsModal
        isOpen={showDetailsModal}
        onClose={() => setShowDetailsModal(false)}
        stockInfo={stockInfo}
        livePrice={livePrice}
        prevClose={prevClose || livePrice}
        metrics={stockMetrics}
      />
    </div>
  );
}

// Default Market Discovery Hub (7 Categories with Real-Time Sorted Top 20 Stocks)
export default function ArenaDashboard({ selectedSymbol, onSelectSymbol }) {
  const [activeCategoryId, setActiveCategoryId] = useState('GAINERS');
  const [screenerData, setScreenerData] = useState({
    gainers: [],
    losers: [],
    intraday: [],
    recommended: [],
    heavyweights: [],
    momentum: [],
  });
  const [recentSymbols, setRecentSymbols] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(RECENT_VISITED_KEY) || '[]');
      return Array.isArray(saved) && saved.length > 0
        ? saved
        : ['TATASTEEL', 'RELIANCE', 'HDFCBANK', 'INFY', 'SBIN'];
    } catch {
      return ['TATASTEEL', 'RELIANCE', 'HDFCBANK', 'INFY', 'SBIN'];
    }
  });
  const [recentQuotes, setRecentQuotes] = useState({});
  const [loadingScreener, setLoadingScreener] = useState(true);
  const [highlightList, setHighlightList] = useState(false);

  const stocksListRef = useRef(null);

  // Record every visited stock into Top 20 Recently Visited history
  useEffect(() => {
    if (!selectedSymbol) return;
    setRecentSymbols((prev) => {
      const next = [selectedSymbol, ...prev.filter((s) => s !== selectedSymbol)].slice(0, 20);
      localStorage.setItem(RECENT_VISITED_KEY, JSON.stringify(next));
      return next;
    });
  }, [selectedSymbol]);

  // Fetch Real-Time Live Screener
  useEffect(() => {
    if (selectedSymbol) return;
    let cancelled = false;

    async function loadLiveScreener() {
      setLoadingScreener(true);
      try {
        const res = await fetch('/api/market/screener');
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && data?.gainers) {
          setScreenerData(data);
        }
      } catch {
        // Keep previous screener snapshot on temporary drop
      } finally {
        if (!cancelled) setLoadingScreener(false);
      }
    }

    loadLiveScreener();

    const timer = setInterval(() => {
      const status = getIndianMarketStatus();
      if (status.session === 'LIVE' || status.session === 'PRE_OPEN') {
        loadLiveScreener();
      }
    }, 10000);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [selectedSymbol]);

  // Fetch live quotes for Recently Visited Top 20 shares
  useEffect(() => {
    if (selectedSymbol || activeCategoryId !== 'RECENT' || recentSymbols.length === 0) return;
    let cancelled = false;

    async function loadRecentQuotes() {
      try {
        const tickers = recentSymbols
          .map((sym) => {
            const found = NSE_STOCKS.find((s) => s.symbol === sym);
            return `${sym}${found?.exchange === 'BSE' ? '.BO' : '.NS'}`;
          })
          .join(',');
        const res = await fetch(`/api/stocks/quotes?symbols=${encodeURIComponent(tickers)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && data?.quotes) {
          setRecentQuotes((prev) => ({ ...prev, ...data.quotes }));
        }
      } catch {
        // Silent fallback
      }
    }

    loadRecentQuotes();
    return () => {
      cancelled = true;
    };
  }, [selectedSymbol, activeCategoryId, recentSymbols]);

  const activeCategory =
    MARKET_CATEGORIES.find((c) => c.id === activeCategoryId) || MARKET_CATEGORIES[0];

  const displayedStocks = useMemo(() => {
    if (activeCategoryId === 'RECENT') {
      return recentSymbols.slice(0, 20).map((sym) => {
        const meta = NSE_STOCKS.find((s) => s.symbol === sym) || {
          symbol: sym,
          name: `${sym} Limited`,
          sector: 'NSE Equity',
          exchange: 'NSE',
          basePrice: 100,
        };
        const ticker = `${sym}${meta.exchange === 'BSE' ? '.BO' : '.NS'}`;
        const q = recentQuotes[ticker];
        return {
          ...meta,
          livePrice: q?.price ?? meta.basePrice,
          changePct: q?.changePct ?? 0,
        };
      });
    }

    const bucketMap = {
      GAINERS: screenerData.gainers,
      LOSERS: screenerData.losers,
      INTRADAY: screenerData.intraday,
      RECOMMENDED: screenerData.recommended,
      TOP_SHARES: screenerData.heavyweights,
      HIGH_BETA: screenerData.momentum,
    };

    const liveItems = bucketMap[activeCategoryId] || [];
    return liveItems.slice(0, 20).map((item) => {
      const meta = NSE_STOCKS.find((s) => s.symbol === item.symbol) || {
        symbol: item.symbol,
        name: `${item.symbol} Limited`,
        sector: 'NSE Equity',
        exchange: 'NSE',
      };
      return {
        ...meta,
        livePrice: item.price,
        changePct: item.changePct,
      };
    });
  }, [activeCategoryId, screenerData, recentSymbols, recentQuotes]);

  function handleSelectCategory(catId) {
    setActiveCategoryId(catId);
    setHighlightList(true);

    setTimeout(() => {
      if (stocksListRef.current) {
        stocksListRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 80);

    setTimeout(() => setHighlightList(false), 1200);
  }

  if (selectedSymbol) {
    return (
      <ActiveStockWorkspace
        symbol={selectedSymbol}
        onBack={() => onSelectSymbol(null)}
        onSelectSymbol={onSelectSymbol}
      />
    );
  }

  return (
    <div className="space-y-6 page-transition">
      <MistakeTipCard />

      {/* Solid Dark Header Banner */}
      <div
        style={{ backgroundColor: '#09090e' }}
        className="card-3d bg-[#09090e] rounded-3xl p-6 border border-pink-400/35 flex flex-wrap items-center justify-between gap-4 shadow-xl"
      >
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pink-500/15 border border-pink-400/35 text-[11px] font-extrabold text-pink-200">
            <Sparkles className="w-3.5 h-3.5 text-orange-400" />
            Real-Time NSE & BSE Market Screener (Top 20 Per Category)
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold text-gradient-subtle">
            Live <span className="text-gradient-primary">Market Discovery Hub</span>
          </h2>
          <p className="text-xs md:text-sm text-gray-300">
            Sorted dynamically from live exchange prices—click any category to slide down to its{' '}
            <span className="highlight-badge">Top 20 Live Shares</span> and launch charts.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-300 bg-[#0d1f18] border border-emerald-500/40 px-4 py-2.5 rounded-xl">
          <Radio className={`w-4 h-4 ${loadingScreener ? 'animate-spin' : 'animate-pulse'}`} />
          {loadingScreener ? 'Sorting Live Market...' : '100% Live Sorted Feed'}
        </div>
      </div>

      {/* 7 Solid Dark 3D Category Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {MARKET_CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const isSelected = cat.id === activeCategoryId;
          const countLabel =
            cat.id === 'RECENT' ? `${recentSymbols.length} Visited` : 'Top 20 Live';

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleSelectCategory(cat.id)}
              style={{
                backgroundColor: isSelected ? '#161020' : '#09090e',
              }}
              className={`card-3d text-left p-5 rounded-2xl border-2 transition-all shadow-[0_14px_32px_rgba(0,0,0,0.9)] cursor-pointer ${
                isSelected
                  ? 'border-orange-400 shadow-orange-glow'
                  : 'border-pink-500/30 hover:border-pink-400/75'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div
                  className={`p-2.5 rounded-xl border ${
                    isSelected
                      ? 'bg-orange-500 text-white border-orange-300 shadow-orange-glow'
                      : 'bg-[#14141d] text-pink-300 border-pink-400/35'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>

                <span className="text-[10px] px-2.5 py-1 rounded-full bg-[#161622] border border-pink-400/30 text-pink-200 font-extrabold uppercase tracking-wider">
                  {cat.badge}
                </span>
              </div>

              <h3 className="text-base font-extrabold text-gradient-subtle">{cat.title}</h3>
              <p className="text-xs text-gray-300 mt-1 leading-relaxed">{cat.subtitle}</p>

              <div className="mt-3 pt-2.5 border-t border-pink-500/20 flex items-center justify-between text-[11px] font-bold">
                <span className="text-pink-300">{countLabel}</span>
                <span className="text-orange-400 flex items-center gap-1">
                  {isSelected ? 'Viewing Below' : 'View Top 20'}{' '}
                  <ChevronDown className="w-3.5 h-3.5" />
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Target Scroll Section: Top 20 Live Stocks List */}
      <div
        ref={stocksListRef}
        style={{ backgroundColor: '#09090e' }}
        className={`scroll-mt-24 bg-[#09090e] rounded-3xl p-5 md:p-6 border-2 transition-all duration-500 space-y-4 shadow-[0_20px_50px_rgba(0,0,0,0.95)] ${
          highlightList
            ? 'border-orange-400 shadow-orange-glow scale-[1.005]'
            : 'border-pink-400/35'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-pink-500/25">
          <div>
            <h3 className="text-lg md:text-xl font-extrabold text-gradient-primary">
              {activeCategory.title} — Click Any Share to Open Chart & Trade
            </h3>
            <p className="text-xs text-gray-300 mt-0.5">{activeCategory.subtitle}</p>
          </div>
          <span className="highlight-badge text-xs">
            {displayedStocks.length} Live Sorted Shares
          </span>
        </div>

        {loadingScreener && displayedStocks.length === 0 ? (
          <div className="py-12 text-center text-sm font-bold text-pink-300 animate-pulse">
            Fetching & sorting real-time NSE market prices...
          </div>
        ) : (
          <div
            key={activeCategoryId}
            className="grid grid-cols-1 md:grid-cols-2 gap-3.5 page-transition"
          >
            {displayedStocks.map((stock, idx) => {
              const isPositive = stock.changePct >= 0;

              return (
                <button
                  key={stock.symbol}
                  type="button"
                  onClick={() => onSelectSymbol(stock.symbol)}
                  style={{ backgroundColor: '#0e0e15' }}
                  className="card-3d p-4 rounded-2xl bg-[#0e0e15] border border-pink-500/30 hover:border-orange-400 flex items-center justify-between text-left group transition-all cursor-pointer"
                >
                  <div className="min-w-0 pr-3">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-300 font-extrabold">
                        #{idx + 1}
                      </span>
                      <span className="text-base font-extrabold text-white group-hover:text-orange-300 transition-colors">
                        {stock.symbol}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-[#1b1526] border border-pink-400/30 text-pink-300 font-bold">
                        {stock.exchange}
                      </span>
                      <span className="text-[10px] text-gray-400 hidden sm:inline">
                        • {stock.sector}
                      </span>
                    </div>
                    <p className="text-xs text-gray-300 truncate mt-1">{stock.name}</p>
                  </div>

                  <div className="text-right shrink-0 flex items-center gap-3">
                    <div>
                      <p className="text-base font-extrabold text-gradient-subtle">
                        ₹
                        {Number(stock.livePrice).toLocaleString('en-IN', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </p>
                      <p
                        className={`text-xs font-extrabold ${
                          isPositive ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {isPositive ? '+' : ''}
                        {Number(stock.changePct).toFixed(2)}%
                      </p>
                    </div>

                    <div className="h-9 w-9 rounded-xl bg-orange-500/15 group-hover:bg-orange-500 text-orange-400 group-hover:text-white flex items-center justify-center border border-orange-500/35 transition-all">
                      <ArrowUpRight className="w-4 h-4" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}