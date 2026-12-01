import { useState } from 'react';
import { Search, ChevronDown } from 'lucide-react';
import { NSE_STOCKS } from '../../utils/nseStocksList';

export default function StockSearch({ selectedSymbol = 'TATASTEEL', onSelect }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const filtered = NSE_STOCKS.filter(
    (s) =>
      s.symbol.toLowerCase().includes(query.toLowerCase()) ||
      s.name.toLowerCase().includes(query.toLowerCase())
  );

  const current = NSE_STOCKS.find((s) => s.symbol === selectedSymbol) || NSE_STOCKS[0];

  return (
    <div className="relative z-40">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between gap-3 px-4 py-2 rounded-xl bg-[#070709]/90 border border-pink-400/40 hover:border-pink-400 text-left transition shadow-pink-glow"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-white text-sm md:text-base">
              {current.symbol}
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-pink-500/20 text-pink-300 font-semibold">
              {current.exchange || 'NSE'}
            </span>
          </div>
          <p className="text-[11px] text-gray-400 truncate">{current.name}</p>
        </div>
        <ChevronDown className="w-4 h-4 text-orange-400 shrink-0" />
      </button>

      {open && (
        <div className="absolute left-0 right-0 mt-2 w-72 md:w-80 rounded-2xl bg-[#111116] border border-pink-400/40 shadow-2xl p-2 z-50">
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#070709] border border-pink-500/20 mb-2">
            <Search className="w-4 h-4 text-pink-400" />
            <input
              type="text"
              placeholder="Search 100+ NSE / BSE stocks..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="bg-transparent text-sm text-white placeholder-gray-500 focus:outline-none w-full"
            />
          </div>

          <div className="max-h-60 overflow-y-auto space-y-1">
            {filtered.map((stock) => (
              <button
                key={stock.symbol}
                type="button"
                onClick={() => {
                  if (onSelect) onSelect(stock.symbol);
                  setOpen(false);
                  setQuery('');
                }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-sm transition ${
                  stock.symbol === selectedSymbol
                    ? 'bg-orange-500 text-white font-bold'
                    : 'text-gray-300 hover:bg-pink-500/15 hover:text-pink-200'
                }`}
              >
                <div className="min-w-0 pr-2">
                  <div className="flex items-center gap-1.5">
                    <p className="font-bold">{stock.symbol}</p>
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded font-extrabold ${
                        stock.exchange === 'BSE'
                          ? 'bg-pink-500/30 text-pink-200'
                          : 'bg-white/10 text-gray-300'
                      }`}
                    >
                      {stock.exchange || 'NSE'}
                    </span>
                  </div>
                  <p className="text-[11px] opacity-75 truncate">{stock.name}</p>
                </div>
                <span className="text-xs font-mono shrink-0">₹{stock.basePrice}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}