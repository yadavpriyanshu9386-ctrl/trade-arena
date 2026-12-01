import { Wallet, Award, BarChart3, Layers } from 'lucide-react';
import { useAuthWallet } from '../context/AuthWalletContext';
import HoldingsTable from '../components/portfolio/HoldingsTable';
import OrderBook from '../components/portfolio/OrderBook';
import { NSE_STOCKS } from '../utils/nseStocksList';

export default function PortfolioPage() {
  const { user, holdings } = useAuthWallet();

  const investedValue = holdings.reduce((acc, h) => {
    const ltp = NSE_STOCKS.find((s) => s.symbol === h.symbol)?.basePrice || h.avg_buy_price;
    return acc + ltp * h.quantity;
  }, 0);

  const totalNetWorth = Number((user.virtual_balance + investedValue).toFixed(2));
  const netReturnPct = Number((((totalNetWorth - 100000) / 100000) * 100).toFixed(2));
  const winRate =
    user.total_trades > 0 ? Math.round((user.win_count / user.total_trades) * 100) : 0;

  const stats = [
    {
      label: 'Total Net Worth',
      value: `₹${totalNetWorth.toLocaleString('en-IN')}`,
      sub: `${netReturnPct >= 0 ? '+' : ''}${netReturnPct}% vs Starter`,
      icon: Wallet,
    },
    {
      label: 'Available Coins',
      value: `₹${user.virtual_balance.toLocaleString('en-IN')}`,
      sub: 'Ready to deploy',
      icon: Layers,
    },
    {
      label: 'Completed Trades',
      value: user.total_trades,
      sub: `${user.win_count} Winning exits`,
      icon: BarChart3,
    },
    {
      label: 'Swing Win Rate',
      value: `${winRate}%`,
      sub: winRate >= 50 ? 'Strong edge' : 'Keep practicing',
      icon: Award,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((st) => {
          const Icon = st.icon;
          return (
            <div
              key={st.label}
              className="glass-panel rounded-2xl p-5 border border-pink-400/25 shadow-pink-glow"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-pink-200/75 font-semibold">{st.label}</span>
                <Icon className="w-4 h-4 text-orange-400" />
              </div>
              <p className="text-2xl font-extrabold text-white">{st.value}</p>
              <p className="text-xs text-pink-300/80 mt-1">{st.sub}</p>
            </div>
          );
        })}
      </div>

      <HoldingsTable />
      <OrderBook />
    </div>
  );
}