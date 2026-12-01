import { useAuthWallet } from '../../context/AuthWalletContext';

export default function OrderBook() {
  const { orders } = useAuthWallet();

  if (orders.length === 0) {
    return (
      <div className="glass-panel rounded-2xl p-6 text-center border border-pink-400/20">
        <p className="text-sm text-gray-400">No executed orders in your journal yet.</p>
      </div>
    );
  }

  return (
    <div className="glass-panel rounded-2xl p-5 border border-pink-400/25 overflow-x-auto">
      <h3 className="text-sm font-extrabold uppercase tracking-wider text-pink-300 mb-4">
        Executed Order Book ({orders.length})
      </h3>

      <table className="w-full text-left border-collapse text-xs md:text-sm">
        <thead>
          <tr className="border-b border-pink-500/20 text-pink-200/70 text-xs">
            <th className="py-2.5 px-3">Time</th>
            <th className="py-2.5 px-3">Symbol</th>
            <th className="py-2.5 px-3">Type</th>
            <th className="py-2.5 px-3">Trigger</th>
            <th className="py-2.5 px-3">Qty @ Price</th>
            <th className="py-2.5 px-3">Taxes/STT</th>
            <th className="py-2.5 px-3 text-right">Net P&L</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {orders.map((ord) => (
            <tr key={ord.id} className="hover:bg-white/5">
              <td className="py-2.5 px-3 text-gray-400 text-xs">{ord.created_at}</td>
              <td className="py-2.5 px-3 font-bold text-white">{ord.symbol}</td>
              <td className="py-2.5 px-3">
                <span
                  className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                    ord.order_type === 'BUY'
                      ? 'bg-orange-500/20 text-orange-300'
                      : 'bg-pink-500/20 text-pink-300'
                  }`}
                >
                  {ord.order_type}
                </span>
              </td>
              <td className="py-2.5 px-3 text-xs text-gray-300">{ord.trigger_reason}</td>
              <td className="py-2.5 px-3 text-gray-200">
                {ord.quantity} @ ₹{ord.price}
              </td>
              <td className="py-2.5 px-3 text-pink-300/80 text-xs">₹{ord.charges}</td>
              <td className="py-2.5 px-3 text-right font-bold">
                {ord.order_type === 'SELL' ? (
                  <span className={ord.realized_pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                    {ord.realized_pnl >= 0 ? '+' : ''}₹{ord.realized_pnl}
                  </span>
                ) : (
                  <span className="text-gray-500">—</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}