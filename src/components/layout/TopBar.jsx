import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Coins,
  Briefcase,
  TrendingUp,
  TrendingDown,
  Radio,
  X,
  LogOut,
} from 'lucide-react';
import { NSE_STOCKS } from '../../utils/nseStocksList';
import { useAuthWallet } from '../../context/AuthWalletContext';
import { getIndianMarketStatus } from '../../hooks/useStockData';

export default function TopBar({ selectedSymbol, onSelectSymbol }) {
  const { user, holdings, logoutUser } = useAuthWallet();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [liveQuotes, setLiveQuotes] = useState({});
  const [loadingQuotes, setLoadingQuotes] = useState(false);

  const dropdownRef = useRef(null);

  // Filter across all 2,100+ NSE & BSE stocks (prioritize exact symbol prefix matches first)
  const filteredStocks = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return NSE_STOCKS.slice(0, 15);

    const exactStarts = [];
    const partialMatches = [];

    for (let i = 0; i < NSE_STOCKS.length; i++) {
      const s = NSE_STOCKS[i];
      const sym = s.symbol.toLowerCase();
      const name = s.name.toLowerCase();
      const sector = (s.sector || '').toLowerCase();

      if (sym.startsWith(q)) {
        exactStarts.push(s);
      } else if (sym.includes(q) || name.includes(q) || sector.includes(q)) {
        partialMatches.push(s);
      }

      if (exactStarts.length + partialMatches.length >= 20) break;
    }

    return [...exactStarts, ...partialMatches].slice(0, 15);
  }, [query]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleOutsideClick(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Fetch live NSE/BSE prices for visible search results using working /api/stock endpoint
  useEffect(() => {
    if (!isOpen || filteredStocks.length === 0) return;

    let cancelled = false;

    async function loadBatchQuotes() {
      setLoadingQuotes(true);
      try {
        const results = await Promise.all(
          filteredStocks.map(async (s) => {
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
          setLiveQuotes((prev) => ({ ...prev, ...updated }));
        }
      } finally {
        if (!cancelled) setLoadingQuotes(false);
      }
    }

    loadBatchQuotes();

    const timer = setInterval(() => {
      const status = getIndianMarketStatus();
      if (status.session === 'LIVE' || status.session === 'PRE_OPEN') {
        loadBatchQuotes();
      }
    }, 6000);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [isOpen, filteredStocks]);

  const investedCapital = holdings.reduce(
    (sum, item) => sum + Number(item.avg_buy_price) * Number(item.quantity),
    0
  );

  const selectedStockObj = selectedSymbol
    ? NSE_STOCKS.find((s) => s.symbol === selectedSymbol)
    : null;

  function handleSelectStock(symbol) {
    onSelectSymbol(symbol);
    setQuery('');
    setIsOpen(false);
    navigate('/arena');
  }

  function handleLogout() {
    logoutUser();
    navigate('/');
  }

  return (
    <header
      style={{ backgroundColor: '#09090e' }}
      className="sticky top-0 z-40 bg-[#09090e] border-b border-pink-500/30 px-4 md:px-6 py-3 flex flex-wrap items-center justify-between gap-3 shadow-lg"
    >
      {/* LEFT: Solid-Dark Stock Search Selector with Right-Side Live Prices */}
      <div ref={dropdownRef} className="relative w-full md:w-[420px]">
        <div
          onClick={() => setIsOpen(true)}
          className={`flex items-center rounded-2xl bg-[#050508] border transition-all duration-300 px-3.5 py-2.5 ${
            isOpen
              ? 'border-orange-400 shadow-orange-glow'
              : 'border-pink-500/35 hover:border-pink-400/60'
          }`}
        >
          <Search className="w-4 h-4 text-orange-400 mr-2.5 shrink-0" />
          <input
            type="text"
            placeholder={
              selectedSymbol
                ? `Search ${NSE_STOCKS.length.toLocaleString('en-IN')}+ stocks (Active: ${selectedSymbol})...`
                : `Search ${NSE_STOCKS.length.toLocaleString('en-IN')}+ NSE/BSE stocks...`
            }
            value={query}
            onFocus={() => setIsOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
            }}
            className="w-full bg-transparent text-xs md:text-sm text-white font-semibold placeholder-gray-400 focus:outline-none"
          />

          {query ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setQuery('');
              }}
              className="text-gray-400 hover:text-white ml-2 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          ) : selectedStockObj ? (
            <span className="ml-2 px-2 py-0.5 rounded-md bg-pink-500/20 border border-pink-400/30 text-[10px] font-extrabold text-pink-200 shrink-0">
              {selectedStockObj.exchange}
            </span>
          ) : (
            <span className="ml-2 px-2 py-0.5 rounded-md bg-orange-500/20 border border-orange-400/30 text-[10px] font-extrabold text-orange-200 shrink-0">
              NSE • BSE
            </span>
          )}
        </div>

        {/* EXPANDED SOLID-DARK DROPDOWN LIST */}
        {isOpen && (
          <div
            style={{ backgroundColor: '#09090e' }}
            className="absolute left-0 right-0 mt-2 rounded-2xl bg-[#09090e] border-2 border-pink-400/50 shadow-[0_25px_65px_rgba(0,0,0,0.98)] overflow-hidden z-[999] page-transition"
          >
            {/* Dropdown Header */}
            <div className="px-4 py-2.5 bg-[#050508] border-b border-pink-500/25 flex items-center justify-between text-[11px]">
              <span className="font-extrabold uppercase tracking-wider text-gradient-subtle">
                Select Equity ({filteredStocks.length} Showing)
              </span>
              <span className="flex items-center gap-1.5 text-emerald-400 font-bold">
                <Radio className={`w-3 h-3 ${loadingQuotes ? 'animate-spin' : 'animate-pulse'}`} />
                {loadingQuotes ? 'Syncing Live LTP...' : 'Live Exchange Feed'}
              </span>
            </div>

            {/* Stock Rows */}
            <div className="max-h-80 overflow-y-auto divide-y divide-pink-500/10 bg-[#09090e]">
              {filteredStocks.length === 0 ? (
                <div className="p-6 text-center text-xs text-gray-400">
                  No matching NSE or BSE stock found for “{query}”.
                </div>
              ) : (
                filteredStocks.map((stock) => {
                  const ticker = `${stock.symbol}${stock.exchange === 'BSE' ? '.BO' : '.NS'}`;
                  const quote = liveQuotes[ticker];
                  const hasLivePrice = typeof quote?.price === 'number';
                  const changePct = quote?.changePct ?? 0;
                  const isPositive = changePct >= 0;
                  const isActive = stock.symbol === selectedSymbol;

                  return (
                    <button
                      key={stock.symbol}
                      type="button"
                      onClick={() => handleSelectStock(stock.symbol)}
                      className={`w-full px-4 py-3 flex items-center justify-between text-left transition-all duration-200 hover:bg-[#171222] cursor-pointer ${
                        isActive ? 'bg-[#1a1326] border-l-4 border-orange-500' : 'bg-[#09090e]'
                      }`}
                    >
                      {/* Left: Symbol, Exchange Badge & Company Name */}
                      <div className="min-w-0 pr-3">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-extrabold text-white tracking-wide">
                            {stock.symbol}
                          </span>
                          <span
                            className={`text-[9px] px-1.5 py-0.5 rounded font-extrabold ${
                              stock.exchange === 'BSE'
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                : 'bg-pink-500/20 text-pink-300 border border-pink-500/30'
                            }`}
                          >
                            {stock.exchange}
                          </span>
                          <span className="text-[10px] text-gray-400 hidden sm:inline">
                            - {stock.sector}
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-300 truncate mt-0.5">{stock.name}</p>
                      </div>

                      {/* Right Side: Live Price & Daily % Indicator */}
                      <div className="text-right shrink-0">
                        {hasLivePrice ? (
                          <>
                            <p className="text-sm font-extrabold text-gradient-subtle">
                              ₹
                              {quote.price.toLocaleString('en-IN', {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </p>
                            <p
                              className={`text-[11px] font-extrabold flex items-center justify-end gap-0.5 ${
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
                          </>
                        ) : (
                          <p className="text-[11px] text-pink-300/70 font-bold animate-pulse">
                            Fetching LTP...
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* RIGHT: Virtual Wallet, Deployed Capital & Top-Right Logout Button (Visible on Mobile & Desktop) */}
      <div className="flex items-center justify-between md:justify-end gap-2.5 w-full md:w-auto">
        <div className="flex items-center gap-2.5">
          <div
            style={{ backgroundColor: '#050508' }}
            className="card-3d px-3.5 py-2 rounded-2xl bg-[#050508] border border-pink-400/35 flex items-center gap-2 shadow-pink-glow"
          >
            <div className="p-1.5 rounded-xl bg-orange-500/20 text-orange-400">
              <Coins className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[9px] uppercase tracking-wider text-pink-300/80 font-extrabold">
                Available Coins
              </p>
              <p className="text-xs md:text-sm font-extrabold text-gradient-primary">
                ₹
                {Number(user?.virtual_balance || 0).toLocaleString('en-IN', {
                  minimumFractionDigits: 2,
                })}
              </p>
            </div>
          </div>

          <div
            style={{ backgroundColor: '#050508' }}
            className="card-3d hidden lg:flex px-3.5 py-2 rounded-2xl bg-[#050508] border border-pink-500/25 items-center gap-2"
          >
            <div className="p-1.5 rounded-xl bg-pink-500/15 text-pink-400">
              <Briefcase className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[9px] uppercase tracking-wider text-gray-400 font-extrabold">
                Deployed Margin
              </p>
              <p className="text-xs md:text-sm font-extrabold text-white">
                ₹{investedCapital.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </p>
            </div>
          </div>
        </div>

        {/* TOP-RIGHT LOGOUT BUTTON (Visible on both Phone & Desktop) */}
        <button
          type="button"
          onClick={handleLogout}
          className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-red-500/15 hover:bg-red-500/25 text-red-400 hover:text-red-300 border border-red-500/40 text-xs font-extrabold transition cursor-pointer shrink-0 shadow-md"
          title="Logout"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>
    </header>
  );
}