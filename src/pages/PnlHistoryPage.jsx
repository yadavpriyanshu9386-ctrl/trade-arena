import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  History,
  TrendingUp,
  TrendingDown,
  Award,
  Receipt,
  Search,
  Download,
  ArrowUpRight,
  Calendar,
  Filter,
  Wallet,
  ShieldCheck,
} from 'lucide-react';
import { useAuthWallet } from '../context/AuthWalletContext';

export default function PnlHistoryPage({ onSelectSymbol }) {
  const { user, orders = [], dailyProgress = [] } = useAuthWallet();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState('ALL'); // 'ALL' | 'PROFIT' | 'LOSS' | 'MIS' | 'CNC'

  // Extract all closed / sell / square-off orders that generated Realized P&L
  const ledgerRows = useMemo(() => {
    return (orders || []).map((ord, idx) => {
      const side = (ord.side || ord.type || 'BUY').toUpperCase();
      const product = (ord.product_type || ord.product || 'CNC').toUpperCase();
      const qty = Number(ord.quantity || 0);
      const price = Number(ord.price || ord.exec_price || 0);
      const avgBuy = Number(ord.avg_buy_price || price);
      const charges = Number(ord.charges || ord.brokerage_tax || 0);

      // Compute realized P&L on SELL / SQUARE_OFF orders
      const isClosedTrade =
        side === 'SELL' || side === 'SQUARE_OFF' || typeof ord.realized_pnl === 'number';
      const grossPnl =
        typeof ord.realized_pnl === 'number'
          ? Number(ord.realized_pnl)
          : isClosedTrade
          ? Number(((price - avgBuy) * qty).toFixed(2))
          : 0;
      const netPnl = Number((grossPnl - (isClosedTrade ? charges : 0)).toFixed(2));

      return {
        id: ord.id || `ORD_${idx + 1}`,
        symbol: ord.symbol || 'TATASTEEL',
        side,
        product,
        qty,
        avgBuy,
        price,
        charges,
        grossPnl,
        netPnl,
        isClosedTrade,
        reason: ord.trigger_reason || ord.status || 'EXECUTED',
        timestamp: ord.timestamp || ord.created_at || new Date().toISOString(),
      };
    });
  }, [orders]);

  // Summary Analytics
  const stats = useMemo(() => {
    const closedTrades = ledgerRows.filter((r) => r.isClosedTrade);
    let totalGrossProfit = 0;
    let totalGrossLoss = 0;
    let totalCharges = 0;
    let wins = 0;
    let losses = 0;

    ledgerRows.forEach((r) => {
      totalCharges += r.charges;
      if (r.isClosedTrade) {
        if (r.netPnl >= 0) {
          wins += 1;
          totalGrossProfit += r.netPnl;
        } else {
          losses += 1;
          totalGrossLoss += Math.abs(r.netPnl);
        }
      }
    });

    const netRealizedPnl = Number((totalGrossProfit - totalGrossLoss).toFixed(2));
    const winRate =
      closedTrades.length > 0 ? Number(((wins / closedTrades.length) * 100).toFixed(1)) : 0;

    return {
      totalOrders: ledgerRows.length,
      closedCount: closedTrades.length,
      wins,
      losses,
      winRate,
      totalGrossProfit: Number(totalGrossProfit.toFixed(2)),
      totalGrossLoss: Number(totalGrossLoss.toFixed(2)),
      totalCharges: Number(totalCharges.toFixed(2)),
      netRealizedPnl,
    };
  }, [ledgerRows]);

  // Filtered rows
  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ledgerRows.filter((row) => {
      const matchesQuery =
        !q ||
        row.symbol.toLowerCase().includes(q) ||
        row.side.toLowerCase().includes(q) ||
        row.reason.toLowerCase().includes(q);

      if (!matchesQuery) return false;
      if (filterMode === 'PROFIT') return row.isClosedTrade && row.netPnl > 0;
      if (filterMode === 'LOSS') return row.isClosedTrade && row.netPnl < 0;
      if (filterMode === 'MIS') return row.product === 'MIS';
      if (filterMode === 'CNC') return row.product === 'CNC';
      return true;
    });
  }, [ledgerRows, search, filterMode]);

  // Export P&L Statement as CSV
  function handleExportCsv() {
    const headers = [
      'Order ID',
      'Date & Time',
      'Symbol',
      'Action',
      'Product',
      'Qty',
      'Buy Avg',
      'Exec Price',
      'Taxes & Charges',
      'Net Realized P&L',
      'Note',
    ];
    const csvLines = [
      headers.join(','),
      ...filteredRows.map((r) =>
        [
          r.id,
          `"${new Date(r.timestamp).toLocaleString('en-IN')}"`,
          r.symbol,
          r.side,
          r.product,
          r.qty,
          r.avgBuy.toFixed(2),
          r.price.toFixed(2),
          r.charges.toFixed(2),
          r.isClosedTrade ? r.netPnl.toFixed(2) : 'OPEN_LEG',
          `"${r.reason}"`,
        ].join(',')
      ),
    ];

    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `TradeArena_PnL_Statement_${new Date().toISOString().split('T')[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function handleOpenChart(symbol) {
    if (onSelectSymbol) onSelectSymbol(symbol);
    navigate('/arena');
  }

  return (
    <div className="space-y-6 page-transition">
      {/* Top Solid-Dark Header */}
      <div
        style={{ backgroundColor: '#09090e' }}
        className="card-3d bg-[#09090e] rounded-3xl p-6 border border-pink-400/35 flex flex-wrap items-center justify-between gap-4 shadow-xl"
      >
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pink-500/15 border border-pink-400/35 text-[11px] font-extrabold text-pink-200">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            Verified Tax & Realized P&L Ledger
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold text-gradient-subtle">
            Profit & Loss <span className="text-gradient-primary">Trade History</span>
          </h2>
          <p className="text-xs md:text-sm text-gray-300">
            Audit every CNC Delivery, MIS Intraday, and GTT Stop-Loss execution with exact{' '}
            <span className="highlight-badge">STT, GST & DP Charges</span> deducted.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="px-5 py-3 rounded-xl bg-gradient-to-r from-orange-500 to-pink-500 hover:brightness-110 text-white text-xs font-extrabold uppercase tracking-wider shadow-orange-glow flex items-center gap-2 transition hover:scale-105 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          Download Tax CSV
        </button>
      </div>

      {/* 4 Key Performance Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          style={{ backgroundColor: '#09090e' }}
          className="card-3d bg-[#09090e] p-5 rounded-2xl border border-pink-500/30 space-y-1.5"
        >
          <div className="flex items-center justify-between text-xs text-gray-400 font-bold">
            <span>Net Realized P&L</span>
            <Wallet className="w-4 h-4 text-orange-400" />
          </div>
          <p
            className={`text-2xl font-extrabold ${
              stats.netRealizedPnl >= 0 ? 'text-emerald-400' : 'text-red-400'
            }`}
          >
            {stats.netRealizedPnl >= 0 ? '+' : '-'}₹
            {Math.abs(stats.netRealizedPnl).toLocaleString('en-IN', {
              minimumFractionDigits: 2,
            })}
          </p>
          <p className="text-[11px] text-gray-400">
            Across {stats.closedCount} squared-off trades
          </p>
        </div>

        <div
          style={{ backgroundColor: '#09090e' }}
          className="card-3d bg-[#09090e] p-5 rounded-2xl border border-pink-500/30 space-y-1.5"
        >
          <div className="flex items-center justify-between text-xs text-gray-400 font-bold">
            <span>Win Rate & Accuracy</span>
            <Award className="w-4 h-4 text-pink-400" />
          </div>
          <p className="text-2xl font-extrabold text-gradient-subtle">{stats.winRate}%</p>
          <p className="text-[11px] font-bold">
            <span className="text-emerald-400">{stats.wins} Wins</span> •{' '}
            <span className="text-red-400">{stats.losses} Losses</span>
          </p>
        </div>

        <div
          style={{ backgroundColor: '#09090e' }}
          className="card-3d bg-[#09090e] p-5 rounded-2xl border border-pink-500/30 space-y-1.5"
        >
          <div className="flex items-center justify-between text-xs text-gray-400 font-bold">
            <span>Gross Wins vs Losses</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-base font-extrabold text-emerald-400">
              +₹{stats.totalGrossProfit.toLocaleString('en-IN')}
            </span>
            <span className="text-xs text-gray-500">/</span>
            <span className="text-base font-extrabold text-red-400">
              -₹{stats.totalGrossLoss.toLocaleString('en-IN')}
            </span>
          </div>
          <p className="text-[11px] text-gray-400">Profit Factor Discipline</p>
        </div>

        <div
          style={{ backgroundColor: '#09090e' }}
          className="card-3d bg-[#09090e] p-5 rounded-2xl border border-pink-500/30 space-y-1.5"
        >
          <div className="flex items-center justify-between text-xs text-gray-400 font-bold">
            <span>Total STT, GST & DP</span>
            <Receipt className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-extrabold text-amber-300">
            ₹{stats.totalCharges.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </p>
          <p className="text-[11px] text-gray-400">
            Current Wallet: ₹{Number(user?.virtual_balance || 0).toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* Daily Net-Worth Snapshot Strip */}
      {dailyProgress.length > 0 && (
        <div
          style={{ backgroundColor: '#09090e' }}
          className="bg-[#09090e] rounded-2xl p-5 border border-pink-500/25 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-gradient-subtle flex items-center gap-2">
              <Calendar className="w-4 h-4 text-orange-400" />
              Daily Capital & Net-Worth Progression
            </h3>
            <span className="text-[11px] text-pink-300 font-bold">
              {dailyProgress.length} Active Session Days
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
            {dailyProgress.slice(-6).map((day) => {
              const pnl = Number(day.daily_pnl || 0);
              return (
                <div
                  key={day.date}
                  className="p-3 rounded-xl bg-[#050508] border border-pink-500/20 space-y-1"
                >
                  <p className="text-[10px] text-gray-400 font-bold">{day.date}</p>
                  <p className="text-sm font-extrabold text-white">
                    ₹{Number(day.net_worth || 100000).toLocaleString('en-IN')}
                  </p>
                  <p
                    className={`text-[11px] font-extrabold ${
                      pnl >= 0 ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {pnl >= 0 ? '+' : ''}₹{pnl.toFixed(2)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Search & Filter Controls */}
      <div
        style={{ backgroundColor: '#09090e' }}
        className="bg-[#09090e] rounded-2xl p-4 border border-pink-500/30 flex flex-wrap items-center justify-between gap-4"
      >
        <div className="flex items-center rounded-xl bg-[#050508] border border-pink-500/35 focus-within:border-orange-400 px-3.5 py-2.5 w-full md:w-80">
          <Search className="w-4 h-4 text-orange-400 mr-2.5 shrink-0" />
          <input
            type="text"
            placeholder="Filter by symbol (e.g. TATASTEEL)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-transparent text-xs text-white font-semibold placeholder-gray-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-extrabold text-pink-300 flex items-center gap-1 mr-1">
            <Filter className="w-3.5 h-3.5 text-orange-400" /> View:
          </span>
          {[
            { id: 'ALL', label: `All Orders (${ledgerRows.length})` },
            { id: 'PROFIT', label: 'Profitable Only' },
            { id: 'LOSS', label: 'Loss Trades' },
            { id: 'MIS', label: 'Intraday (MIS 5x)' },
            { id: 'CNC', label: 'Delivery (CNC 1x)' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                filterMode === tab.id
                  ? 'bg-gradient-to-r from-orange-500 to-pink-500 text-white shadow-orange-glow'
                  : 'bg-[#12121a] text-gray-300 hover:text-white border border-pink-500/25'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Complete Order & Realized P&L Ledger Table */}
      <div
        style={{ backgroundColor: '#09090e' }}
        className="bg-[#09090e] rounded-3xl border border-pink-400/35 overflow-hidden shadow-xl"
      >
        <div className="px-6 py-4 border-b border-pink-500/25 flex items-center justify-between">
          <h3 className="text-base font-extrabold text-gradient-subtle flex items-center gap-2">
            <History className="w-4 h-4 text-orange-400" />
            Executed Order Book & Realized P&L Statement
          </h3>
          <span className="text-xs text-gray-400 font-bold">
            Showing {filteredRows.length} Records
          </span>
        </div>

        {filteredRows.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-sm font-bold text-gray-300">
              No matching trade records found yet.
            </p>
            <p className="text-xs text-gray-400">
              Execute your first Buy or Sell trade in the Trading Arena to build your verified P&L statement.
            </p>
            <button
              type="button"
              onClick={() => navigate('/arena')}
              className="mt-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-pink-500 text-white text-xs font-extrabold uppercase tracking-wider shadow-orange-glow cursor-pointer"
            >
              Launch Trading Arena
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#050508] border-b border-pink-500/25 text-[11px] uppercase tracking-wider text-pink-200 font-extrabold">
                  <th className="py-3.5 px-4">Date & Time</th>
                  <th className="py-3.5 px-4">Stock</th>
                  <th className="py-3.5 px-4">Action</th>
                  <th className="py-3.5 px-4">Mode</th>
                  <th className="py-3.5 px-4 text-right">Qty</th>
                  <th className="py-3.5 px-4 text-right">Exec Price</th>
                  <th className="py-3.5 px-4 text-right">STT & Tax</th>
                  <th className="py-3.5 px-4 text-right">Realized P&L</th>
                  <th className="py-3.5 px-4">Trigger / Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-pink-500/15 text-xs">
                {filteredRows.map((row) => {
                  const isBuy = row.side === 'BUY';
                  const isProfit = row.netPnl >= 0;

                  return (
                    <tr
                      key={row.id}
                      className="hover:bg-[#14101d] transition-colors"
                    >
                      <td className="py-3.5 px-4 text-gray-300 font-mono whitespace-nowrap">
                        {new Date(row.timestamp).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>

                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => handleOpenChart(row.symbol)}
                          className="font-extrabold text-white hover:text-orange-300 flex items-center gap-1 cursor-pointer"
                        >
                          {row.symbol}
                          <ArrowUpRight className="w-3.5 h-3.5 text-orange-400" />
                        </button>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-md font-extrabold text-[10px] ${
                            isBuy
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35'
                              : 'bg-red-500/20 text-red-300 border border-red-500/35'
                          }`}
                        >
                          {row.side}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded bg-pink-500/15 text-pink-200 border border-pink-400/30 font-bold text-[10px]">
                          {row.product}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right font-bold text-white">
                        {row.qty}
                      </td>

                      <td className="py-3.5 px-4 text-right font-extrabold text-gray-200">
                        ₹{row.price.toFixed(2)}
                      </td>

                      <td className="py-3.5 px-4 text-right text-amber-300 font-semibold">
                        -₹{row.charges.toFixed(2)}
                      </td>

                      <td className="py-3.5 px-4 text-right font-extrabold">
                        {row.isClosedTrade ? (
                          <span
                            className={`inline-flex items-center gap-1 ${
                              isProfit ? 'text-emerald-400' : 'text-red-400'
                            }`}
                          >
                            {isProfit ? (
                              <TrendingUp className="w-3.5 h-3.5" />
                            ) : (
                              <TrendingDown className="w-3.5 h-3.5" />
                            )}
                            {isProfit ? '+' : '-'}₹{Math.abs(row.netPnl).toFixed(2)}
                          </span>
                        ) : (
                          <span className="text-gray-500 font-semibold">Entry Leg</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="text-[11px] text-pink-200/80 font-semibold">
                          {row.reason}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}