import { TrendingUp, TrendingDown } from 'lucide-react';
import { useAuthWallet } from '../../context/AuthWalletContext';
import { NSE_STOCKS } from '../../utils/nseStocksList';

export default function HoldingsTable({ currentSymbol, currentLivePrice, onSelectStock }) {
  const { holdings, executeSell } = useAuthWallet();

  if (holdings.length === 0) {
    return (
      <div className="glass-panel rounded-2xl p-6 text-center border border-pink-400/20">
        <p className="text-pink-200 font-semibold text-sm">No Active Positions Yet</p>
        <p className="text-xs text-gray-400 mt-1">
          Use the order panel on the right to buy your first NSE stock with virtual coins!
        </p>
      </div>
    );
  }

  return (
    <div className="glass-panel rounded-2xl p-5 border border-pink-400/25 overflow-x-auto">
      <h3 className="text-sm font-extrabold uppercase tracking-wider text-pink-300 mb-4">
        Active Swing Positions ({holdings.length})
      </h3>

      <table className="w-full text-left border-collapse text-xs md:text-sm">
        <thead>
          <tr className="border-b border-pink-500/20 text-pink-200/70 text-xs">
            <th className="py-2.5 px-3">Stock</th>
            <th className="py-2.5 px-3">Qty</th>
            <th className="py-2.5 px-3">Avg Buy</th>
            <th className="py-2.5 px-3">LTP</th>
            <th className="py-2.5 px-3">GTT SL / Target</th>
            <th className="py-2.5 px-3">Unrealized P&L</th>
            <th className="py-2.5 px-3 text-right">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {holdings.map((item) => {
            const fallback = NSE_STOCKS.find((s) => s.symbol === item.symbol)?.basePrice || item.avg_buy_price;
            const ltp = item.symbol === currentSymbol && currentLivePrice > 0 ? currentLivePrice : fallback;
            const pnl = Number(((ltp - item.avg_buy_price) * item.quantity).toFixed(2));
            const pnlPct = Number((((ltp - item.avg_buy_price) / item.avg_buy_price) * 100).toFixed(2));

            return (
              <tr key={item.symbol} className="hover:bg-white/5 transition">
                <td
                  onClick={() => onSelectStock && onSelectStock(item.symbol)}
                  className="py-3 px-3 font-extrabold text-white cursor-pointer hover:text-pink-400"
                >
                  {item.symbol}
                </td>
                <td className="py-3 px-3 text-gray-300">{item.quantity}</td>
                <td className="py-3 px-3 text-gray-300">₹{item.avg_buy_price}</td>
                <td className="py-3 px-3 font-bold text-white">₹{ltp}</td>
                <td className="py-3 px-3 text-xs">
                  <span className="text-red-400">
                    {item.stop_loss ? `₹${item.stop_loss}` : 'None'}
                  </span>
                  <span className="text-gray-500 mx-1">/</span>
                  <span className="text-orange-400">
                    {item.target_price ? `₹${item.target_price}` : 'None'}
                  </span>
                </td>
                <td className="py-3 px-3 font-bold">
                  <div className={`flex items-center gap-1 ${pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {pnl >= 0 ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                    <span>
                      {pnl >= 0 ? '+' : ''}₹{pnl} ({pnlPct}%)
                    </span>
                  </div>
                </td>
                <td className="py-3 px-3 text-right">
                  <button
                    onClick={() =>
                      executeSell({
                        symbol: item.symbol,
                        price: ltp,
                        quantity: item.quantity,
                        triggerReason: 'MANUAL',
                      })
                    }
                    className="px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold shadow-orange-glow transition"
                  >
                    Exit All
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}