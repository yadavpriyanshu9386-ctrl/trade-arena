import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Radio,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  Layers,
  Filter,
} from 'lucide-react';
import { NSE_STOCKS } from '../utils/nseStocksList';
import { getIndianMarketStatus } from '../hooks/useStockData';

export default function WatchlistPage({ onSelectSymbol }) {
  const [search, setSearch] = useState('');
  const [selectedSector, setSelectedSector] = useState('ALL');
  const [quotes, setQuotes] = useState({});
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  // Extract unique sectors dynamically from 2,000+ stocks
  const sectors = useMemo(() => {
    const set = new Set(['ALL']);
    NSE_STOCKS.forEach((s) => {
      if (s.sector) set.add(s.sector);
    });
    return Array.from(set).slice(0, 14);
  }, []);

  // Filter across all 2,000+ stocks (paginated to top 30 matches for instant 60fps UI)
  const visibleStocks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return NSE_STOCKS.filter((s) => {
      const matchesSector = selectedSector === 'ALL' || s.sector === selectedSector;
      const matchesQuery =
        !q ||
        s.symbol.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.sector.toLowerCase().includes(q);
      return matchesSector && matchesQuery;
    }).slice(0, 24);
  }, [search, selectedSector]);

  useEffect(() => {
    if (visibleStocks.length === 0) return;
    let cancelled = false;

    async function fetchBatch() {
      setLoading(true);
      try {
        const results = await Promise.all(
          visibleStocks.map(async (s) => {
            const ticker = `${s.symbol}${s.exchange === 'BSE' ? '.BO' : '.NS'}`;
            try {
              const res = await fetch(
                `/api/stock?symbol=${encodeURIComponent(s.symbol)}&exchange=${
                  s.exchange || 'NSE'
                }&timeframe=1d`
              );
              if (!res.ok) return null;
              const data = await res.json();
              if (!data?.regularMarketPrice) return null;

              const price = Number(data.regularMarketPrice);
              const prev = Number(data.previousClose || price);
              const changePct = prev > 0 ? ((price - prev) / prev) * 100 : 0;

              return [ticker, { price, changePct }];
            } catch {
              return null;
            }
          })
        );

        if (!cancelled) {
          const updated = {};
          results.forEach((item) => {
            if (item) {
              updated[item[0]] = item[1];
            }
          });
          setQuotes((prev) => ({ ...prev, ...updated }));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchBatch();

    const timer = setInterval(() => {
      const status = getIndianMarketStatus();
      if (status.session === 'LIVE' || status.session === 'PRE_OPEN') {
        fetchBatch();
      }
    }, 8000);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [visibleStocks]);
  function openInArena(symbol) {
    onSelectSymbol(symbol);
    navigate('/arena');
  }

  return (
    <div className="space-y-6 page-transition">
      {/* Solid Dark Header */}
      <div
        style={{ backgroundColor: '#09090e' }}
        className="card-3d bg-[#09090e] rounded-3xl p-6 border border-pink-400/35 flex flex-wrap items-center justify-between gap-4 shadow-xl"
      >
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pink-500/15 border border-pink-400/35 text-[11px] font-extrabold text-pink-200 mb-2">
            <Layers className="w-3.5 h-3.5 text-orange-400" />
            Complete Indian Equity Directory ({NSE_STOCKS.length.toLocaleString('en-IN')} Listed Stocks)
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold text-gradient-subtle">
            All NSE & BSE <span className="text-gradient-primary">Market Watchlist Radar</span>
          </h2>
          <p className="text-xs md:text-sm text-gray-300 mt-1">
            Search across <span className="highlight-badge">{NSE_STOCKS.length}+ Indian Equities</span>{' '}
            including Large-Cap, Mid-Cap, Small-Cap, and Penny stocks—click any row to launch its
            live chart & order terminal.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-300 bg-[#0d1f18] border border-emerald-500/40 px-4 py-2.5 rounded-xl">
          <Radio className={`w-4 h-4 ${loading ? 'animate-spin' : 'animate-pulse'}`} />
          {loading ? 'Syncing Exchange Feed...' : 'Live Exchange Sync'}
        </div>
      </div>

      {/* Search & Sector Filter Bar */}
      <div
        style={{ backgroundColor: '#09090e' }}
        className="bg-[#09090e] rounded-2xl p-4 border border-pink-500/30 space-y-4"
      >
        <div className="flex items-center rounded-xl bg-[#050508] border border-pink-500/35 focus-within:border-orange-400 px-4 py-3">
          <Search className="w-4 h-4 text-orange-400 mr-3 shrink-0" />
          <input
            type="text"
            placeholder={`Search all ${NSE_STOCKS.length}+ stocks by symbol or company name (e.g. TATASTEEL, MOREPENLAB, BLS, ZOMATO)...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-transparent text-sm text-white font-semibold placeholder-gray-500 focus:outline-none"
          />
        </div>

        {/* Sector Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <span className="text-xs font-extrabold text-pink-300 flex items-center gap-1 shrink-0 mr-1">
            <Filter className="w-3.5 h-3.5 text-orange-400" /> Sector:
          </span>
          {sectors.map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => setSelectedSector(sec)}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all ${
                selectedSector === sec
                  ? 'bg-gradient-to-r from-orange-500 to-pink-500 text-white shadow-orange-glow'
                  : 'bg-[#12121a] text-gray-300 hover:text-white border border-pink-500/25'
              }`}
            >
              {sec}
            </button>
          ))}
        </div>
      </div>

      {/* Stocks Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {visibleStocks.map((stock) => {
          const ticker = `${stock.symbol}${stock.exchange === 'BSE' ? '.BO' : '.NS'}`;
          const quote = quotes[ticker];
          const displayPrice = quote?.price ?? stock.basePrice;
          const changePct = quote?.changePct ?? 0;
          const isPositive = changePct >= 0;

          return (
            <button
              key={stock.symbol}
              type="button"
              onClick={() => openInArena(stock.symbol)}
              style={{ backgroundColor: '#09090e' }}
              className="card-3d bg-[#09090e] p-4 rounded-2xl border border-pink-500/30 hover:border-orange-400 flex items-center justify-between text-left group transition-all shadow-lg"
            >
              <div className="min-w-0 pr-3">
                <div className="flex items-center gap-2">
                  <span className="text-base font-extrabold text-white group-hover:text-orange-300 transition-colors">
                    {stock.symbol}
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-[#1b1526] border border-pink-400/30 text-pink-300 font-bold">
                    {stock.exchange}
                  </span>
                </div>
                <p className="text-xs text-gray-300 truncate mt-1">{stock.name}</p>
                <span className="inline-block mt-1.5 text-[10px] text-pink-300/80 font-bold">
                  {stock.sector}
                </span>
              </div>

              <div className="text-right shrink-0 flex items-center gap-3">
                <div>
                  <p className="text-base font-extrabold text-gradient-subtle">
                    ₹{Number(displayPrice).toLocaleString('en-IN', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </p>
                  {quote ? (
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
                      {changePct.toFixed(2)}%
                    </p>
                  ) : (
                    <p className="text-[10px] text-gray-500 font-semibold">Live LTP</p>
                  )}
                </div>

                <div className="h-9 w-9 rounded-xl bg-orange-500/15 group-hover:bg-orange-500 text-orange-400 group-hover:text-white flex items-center justify-center border border-orange-500/35 transition-all">
                  <ArrowUpRight className="w-4 h-4" />
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}