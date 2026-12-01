import { useState } from 'react';
import { Calculator, ShieldCheck, AlertCircle } from 'lucide-react';
import { useAuthWallet } from '../context/AuthWalletContext';
import { calculateOrderCharges } from '../utils/indianCharges';

export default function CalculatorPage() {
  const { user } = useAuthWallet();
  const [capital, setCapital] = useState(user?.virtual_balance || 100000);
  const [riskPct, setRiskPct] = useState(2);
  const [entryPrice, setEntryPrice] = useState(150);
  const [stopLoss, setStopLoss] = useState(144);
  const [targetPrice, setTargetPrice] = useState(165);

  const maxRiskAmount = Number(((capital * riskPct) / 100).toFixed(2));
  const riskPerShare = Number((entryPrice - stopLoss).toFixed(2));
  const rewardPerShare = Number((targetPrice - entryPrice).toFixed(2));

  const recommendedQty =
    riskPerShare > 0 ? Math.max(1, Math.floor(maxRiskAmount / riskPerShare)) : 0;

  const capitalNeeded = Number((recommendedQty * entryPrice).toFixed(2));
  const riskRewardRatio =
    riskPerShare > 0 && rewardPerShare > 0
      ? (rewardPerShare / riskPerShare).toFixed(2)
      : '0.00';

  const buyCharges = calculateOrderCharges(entryPrice, recommendedQty, 'BUY').totalCharges;
  const sellCharges = calculateOrderCharges(targetPrice, recommendedQty, 'SELL').totalCharges;
  const netTargetProfit = Number(
    (rewardPerShare * recommendedQty - (buyCharges + sellCharges)).toFixed(2)
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="glass-panel rounded-2xl p-6 border border-pink-400/30 shadow-pink-glow">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 rounded-xl bg-orange-500/20 text-orange-400">
            <Calculator className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-white">
              Swing Position Sizing & Risk Calculator
            </h2>
            <p className="text-xs text-pink-200/70">
              Calculate exact share quantity so one bad trade never damages your wallet.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Left Inputs */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-pink-200 mb-1">
                Total Trading Capital (₹)
              </label>
              <input
                type="number"
                value={capital}
                onChange={(e) => setCapital(Number(e.target.value))}
                className="w-full px-4 py-2.5 rounded-xl bg-[#070709] border border-pink-500/30 text-white font-bold focus:outline-none focus:border-pink-400"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-pink-200 mb-1">
                Max Risk Per Trade ({riskPct}% = ₹{maxRiskAmount.toLocaleString('en-IN')})
              </label>
              <input
                type="range"
                min="0.5"
                max="5"
                step="0.5"
                value={riskPct}
                onChange={(e) => setRiskPct(Number(e.target.value))}
                className="w-full accent-orange-500"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-gray-300 mb-1">Entry (₹)</label>
                <input
                  type="number"
                  value={entryPrice}
                  onChange={(e) => setEntryPrice(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-[#070709] border border-pink-500/30 text-white text-sm font-bold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-red-400 mb-1">Stop-Loss (₹)</label>
                <input
                  type="number"
                  value={stopLoss}
                  onChange={(e) => setStopLoss(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-[#070709] border border-red-500/30 text-white text-sm font-bold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-orange-400 mb-1">Target (₹)</label>
                <input
                  type="number"
                  value={targetPrice}
                  onChange={(e) => setTargetPrice(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-[#070709] border border-orange-500/30 text-white text-sm font-bold"
                />
              </div>
            </div>
          </div>

          {/* Right Output Summary */}
          <div className="p-5 rounded-2xl bg-[#070709]/90 border border-pink-400/30 flex flex-col justify-between space-y-4">
            {riskPerShare <= 0 ? (
              <div className="flex items-center gap-2 text-red-400 text-sm font-bold">
                <AlertCircle className="w-5 h-5" />
                Stop-Loss must be lower than Entry Price for a Long trade.
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <span className="text-xs text-pink-200 uppercase font-bold">
                    Recommended Quantity
                  </span>
                  <span className="text-3xl font-extrabold text-orange-400">
                    {recommendedQty} Shares
                  </span>
                </div>

                <div className="space-y-2.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Capital Required:</span>
                    <span className="font-bold text-white">
                      ₹{capitalNeeded.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Risk : Reward Ratio:</span>
                    <span
                      className={`font-extrabold ${
                        Number(riskRewardRatio) >= 2 ? 'text-emerald-400' : 'text-orange-400'
                      }`}
                    >
                      1 : {riskRewardRatio}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Est. Round-Trip STT/DP Taxes:</span>
                    <span className="text-pink-300">
                      ₹{(buyCharges + sellCharges).toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-white/10">
                    <span className="text-pink-200 font-bold">Net Profit at Target:</span>
                    <span className="font-extrabold text-emerald-400">
                      +₹{netTargetProfit.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-pink-500/10 border border-pink-400/25 flex items-center gap-2 text-xs text-pink-200">
                  <ShieldCheck className="w-4 h-4 text-orange-400 shrink-0" />
                  <span>
                    Even if Stop-Loss hits, your maximum loss stays capped at ₹{maxRiskAmount}.
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}