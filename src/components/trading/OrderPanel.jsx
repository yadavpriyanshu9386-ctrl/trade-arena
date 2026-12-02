import { useState, useEffect } from 'react';
import {
  Zap,
  ShieldAlert,
  Target,
  ChevronDown,
  ChevronUp,
  Clock,
  XCircle,
  Sliders,
  Lock,
  Flame,
} from 'lucide-react';
import { useAuthWallet } from '../../context/AuthWalletContext';
import { calculateOrderCharges } from '../../utils/indianCharges';

// Exact Indian Market Hours (Mon-Fri: Pre-Open 9:00-9:15 AM, Live 9:15 AM-3:30 PM IST)
function getMarketClockStatus() {
  const now = new Date();
  const utcTime = now.getTime() + now.getTimezoneOffset() * 60000;
  const istDate = new Date(utcTime + 5.5 * 3600000);

  const day = istDate.getDay(); // 0 = Sun, 6 = Sat
  const isWeekday = day >= 1 && day <= 5;
  const totalMinutes = istDate.getHours() * 60 + istDate.getMinutes();

  const preOpenMin = 9 * 60;         // 9:00 AM IST
  const openMin = 9 * 60 + 15;       // 9:15 AM IST
  const squareOffMin = 15 * 60 + 25; // 3:25 PM Intraday Auto Square-Off
  const closeMin = 15 * 60 + 30;     // 3:30 PM IST

  const isPreOpen = isWeekday && totalMinutes >= preOpenMin && totalMinutes < openMin;
  const isMarketLive = isWeekday && totalMinutes >= openMin && totalMinutes <= closeMin;
  const shouldAutoSquareOff = isWeekday && totalMinutes >= squareOffMin && totalMinutes <= closeMin;

  const timeStr = istDate.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

  return { isPreOpen, isMarketLive, shouldAutoSquareOff, timeStr };
}

export default function OrderPanel({ symbol, livePrice, onPreviewLevels }) {
  const { user, holdings, executeBuy, executeSell } = useAuthWallet();

  const [side, setSide] = useState('BUY'); // 'BUY' | 'SELL'
  const [productType, setProductType] = useState('CNC'); // 'CNC' (Delivery 1x) | 'MIS' (Intraday 5x)
  const [orderType, setOrderType] = useState('MARKET'); // 'MARKET' | 'LIMIT'
  const [limitPrice, setLimitPrice] = useState('');
  const [quantity, setQuantity] = useState(''); // Empty by default

  // SL & Target Bracket
  const [useGtt, setUseGtt] = useState(true);
  const [stopLoss, setStopLoss] = useState('');
  const [targetPrice, setTargetPrice] = useState('');
  const [showTaxes, setShowTaxes] = useState(false);

  // Active Intraday Positions & Pending Limit Orders
  const [intradayPositions, setIntradayPositions] = useState([]);
  const [pendingOrders, setPendingOrders] = useState([]);
  const [clockStatus, setClockStatus] = useState(() => getMarketClockStatus());

  const qtyNum = Number(quantity) || 0;
  const activeHolding = holdings.find((h) => h.symbol === symbol);
  const activeIntraday = intradayPositions.find((p) => p.symbol === symbol);
  const leverage = productType === 'MIS' ? 5 : 1;
  const effectivePrice =
    orderType === 'LIMIT' && Number(limitPrice) > 0 ? Number(limitPrice) : livePrice;

  // Live 1-Second IST Clock + Auto Square-Off Watcher at 3:25–3:30 PM IST
  useEffect(() => {
    const timer = setInterval(() => {
      const status = getMarketClockStatus();
      setClockStatus(status);

      if (status.shouldAutoSquareOff && intradayPositions.length > 0) {
        intradayPositions.forEach((pos) => {
          executeSell({
            symbol: pos.symbol,
            price: pos.symbol === symbol && livePrice > 0 ? livePrice : pos.entryPrice,
            quantity: pos.quantity,
            triggerReason: 'INTRADAY_AUTO_SQUAREOFF_3_30PM',
          });
        });
        setIntradayPositions([]);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [intradayPositions, symbol, livePrice, executeSell]);

  // Suggest tighter SL (-1.5%) & Target (+3%) for Intraday vs (-3% / +6%) for Delivery
  useEffect(() => {
    if (livePrice > 0) {
      setLimitPrice(livePrice.toFixed(2));
      const slMult = productType === 'MIS' ? 0.985 : 0.97;
      const tgtMult = productType === 'MIS' ? 1.03 : 1.06;
      setStopLoss((livePrice * slMult).toFixed(2));
      setTargetPrice((livePrice * tgtMult).toFixed(2));
    }
  }, [symbol, productType]);

  // Live Chart SL & Target Preview Lines
  useEffect(() => {
    if (!onPreviewLevels) return;
    if (side === 'BUY' && useGtt) {
      onPreviewLevels({
        stopLoss: Number(stopLoss) || null,
        targetPrice: Number(targetPrice) || null,
      });
    } else {
      onPreviewLevels({ stopLoss: null, targetPrice: null });
    }
  }, [side, useGtt, stopLoss, targetPrice, onPreviewLevels]);

  // Auto-Trigger Pending Limit Orders during Live Market
  useEffect(() => {
    if (!livePrice || pendingOrders.length === 0 || !clockStatus.isMarketLive) return;

    pendingOrders.forEach((ord) => {
      if (ord.symbol !== symbol) return;

      const hitBuyLimit = ord.side === 'BUY' && livePrice <= ord.limitPrice;
      const hitSellLimit = ord.side === 'SELL' && livePrice >= ord.limitPrice;

      if (hitBuyLimit) {
        executeBuy({
          symbol: ord.symbol,
          price: ord.limitPrice,
          quantity: ord.quantity,
          stopLoss: ord.stopLoss,
          targetPrice: ord.targetPrice,
        });
        if (ord.productType === 'MIS') {
          setIntradayPositions((prev) => [
            ...prev,
            { symbol: ord.symbol, quantity: ord.quantity, entryPrice: ord.limitPrice },
          ]);
        }
        setPendingOrders((prev) => prev.filter((p) => p.id !== ord.id));
      } else if (hitSellLimit) {
        executeSell({
          symbol: ord.symbol,
          price: ord.limitPrice,
          quantity: ord.quantity,
          triggerReason: 'LIMIT_ORDER',
        });
        setPendingOrders((prev) => prev.filter((p) => p.id !== ord.id));
      }
    });
  }, [livePrice, symbol, pendingOrders, clockStatus.isMarketLive, executeBuy, executeSell]);

  // Quick % Capital Allocation Helper
  function handleQuickPercent(pct) {
    if (side === 'BUY') {
      const usableCoins = (user?.virtual_balance || 0) * (pct / 100);
      const perShareMargin = effectivePrice / leverage;
      const maxQty = perShareMargin > 0 ? Math.floor(usableCoins / perShareMargin) : 1;
      setQuantity(Math.max(1, maxQty));
    } else {
      const avail = productType === 'MIS' ? activeIntraday?.quantity : activeHolding?.quantity;
      if (avail) {
        setQuantity(Math.max(1, Math.floor((avail * pct) / 100)));
      }
    }
  }

  // Charges & Risk/Reward Calculations
  const chargeData = calculateOrderCharges(effectivePrice, qtyNum, side, productType);
  const actualMarginRequired =
    qtyNum > 0
      ? Number((chargeData.grossValue / leverage + chargeData.totalCharges).toFixed(2))
      : 0;

  const slNum = Number(stopLoss);
  const tgtNum = Number(targetPrice);
  const riskPerShare = effectivePrice - slNum;
  const rewardPerShare = tgtNum - effectivePrice;
  const rrRatio =
    riskPerShare > 0 && rewardPerShare > 0 ? (rewardPerShare / riskPerShare).toFixed(2) : null;
  const maxLossEst = riskPerShare > 0 ? (riskPerShare * qtyNum).toFixed(0) : 0;
  const maxProfitEst = rewardPerShare > 0 ? (rewardPerShare * qtyNum).toFixed(0) : 0;

  const isTradingClosed = !clockStatus.isMarketLive;

  async function handleSubmitOrder(e) {
    e.preventDefault();
    if (qtyNum <= 0 || effectivePrice <= 0 || isTradingClosed) return;

    if (side === 'BUY') {
      const res = await executeBuy({
        symbol,
        price: executionPrice,
        quantity: qtyNum,
        productType,
        stopLoss: useGtt ? slNum : null,
        targetPrice: useGtt ? tgtNum : null,
      });
      if (res?.success) {
        if (productType === 'MIS') {
          setIntradayPositions((prev) => [
            ...prev,
            { symbol, quantity: qtyNum, entryPrice: executionPrice },
          ]);
        }
        setQuantity('');
      }
    } else {
      const res = await executeSell({
        symbol,
        price: executionPrice,
        quantity: qtyNum,
        productType,
        triggerReason: productType === 'MIS' ? 'INTRADAY_EXIT' : 'MANUAL',
      });
      if (res?.success) {
        if (productType === 'MIS') {
          setIntradayPositions((prev) => prev.filter((p) => p.symbol !== symbol));
        }
        setQuantity('');
      }
    }

    const executionPrice = orderType === 'LIMIT' ? effectivePrice : livePrice;

    if (side === 'BUY') {
      const res = await executeBuy({
        symbol,
        price: executionPrice,
        quantity: qtyNum,
        stopLoss: useGtt ? slNum : null,
        targetPrice: useGtt ? tgtNum : null,
      });
      if (res?.success) {
        if (productType === 'MIS') {
          setIntradayPositions((prev) => [
            ...prev,
            { symbol, quantity: qtyNum, entryPrice: executionPrice },
          ]);
        }
        setQuantity('');
      }
    } else {
      const res = await executeSell({
        symbol,
        price: executionPrice,
        quantity: qtyNum,
        triggerReason: productType === 'MIS' ? 'INTRADAY_EXIT' : 'MANUAL',
      });
      if (res?.success) {
        if (productType === 'MIS') {
          setIntradayPositions((prev) => prev.filter((p) => p.symbol !== symbol));
        }
        setQuantity('');
      }
    }
  }

  return (
    <div className="glass-panel rounded-2xl border border-pink-400/35 shadow-pink-glow overflow-hidden flex flex-col">
      {/* TOP BUY / SELL TABS */}
      <div className="grid grid-cols-2 bg-[#070709]/95 border-b border-pink-500/25">
        <button
          type="button"
          onClick={() => setSide('BUY')}
          className={`py-4 text-sm font-extrabold uppercase tracking-wider transition flex items-center justify-center gap-2 ${
            side === 'BUY'
              ? 'bg-emerald-500/20 text-emerald-300 border-b-2 border-emerald-400'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <Zap className="w-4 h-4" /> Buy {symbol}
        </button>

        <button
          type="button"
          onClick={() => setSide('SELL')}
          className={`py-4 text-sm font-extrabold uppercase tracking-wider transition flex items-center justify-center gap-2 ${
            side === 'SELL'
              ? 'bg-red-500/20 text-red-300 border-b-2 border-red-400'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          Sell {symbol}
          {activeHolding && (
            <span className="px-2 py-0.5 rounded bg-white/10 text-xs">
              {activeHolding.quantity}
            </span>
          )}
        </button>
      </div>

      <form onSubmit={handleSubmitOrder} className="p-5 space-y-4">
        {/* PRODUCT MODE SELECTOR: DELIVERY (CNC 1x) vs INTRADAY (MIS 5x) */}
        <div className="grid grid-cols-2 gap-2.5 p-1.5 rounded-2xl bg-[#070709] border border-pink-500/25">
          <button
            type="button"
            onClick={() => setProductType('CNC')}
            className={`py-2.5 px-3 rounded-xl text-left transition ${
              productType === 'CNC'
                ? 'bg-pink-500/20 border border-pink-400/50 shadow-pink-glow'
                : 'hover:bg-white/5 opacity-70'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-white">DELIVERY</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-pink-500/30 text-pink-200 font-bold">
                CNC 1x
              </span>
            </div>
            <p className="text-[10px] text-gray-400 mt-0.5">Multi-day Swing Hold</p>
          </button>

          <button
            type="button"
            onClick={() => setProductType('MIS')}
            className={`py-2.5 px-3 rounded-xl text-left transition ${
              productType === 'MIS'
                ? 'bg-orange-500/20 border border-orange-400/60 shadow-orange-glow'
                : 'hover:bg-white/5 opacity-70'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-white flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-orange-400" /> INTRADAY
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-orange-500 text-white font-extrabold">
                MIS 5x
              </span>
            </div>
            <p className="text-[10px] text-orange-200/80 mt-0.5">Auto Square-off 3:30 PM</p>
          </button>
        </div>

        {/* MARKET SESSION & INTRADAY STATUS BANNER */}
        <div
          className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 ${
            clockStatus.isMarketLive
              ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200'
              : clockStatus.isPreOpen
              ? 'bg-amber-500/15 border-amber-500/40 text-amber-200'
              : 'bg-red-500/15 border-red-500/40 text-red-200'
          }`}
        >
          {clockStatus.isMarketLive ? (
            <>
              <Clock className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5 animate-pulse" />
              <div>
                <p className="font-bold">
                  {productType === 'MIS'
                    ? 'Intraday Live (5x Margin Active)'
                    : 'NSE/BSE Market Open (Delivery CNC)'}
                </p>
                <p className="text-[11px] opacity-85">
                  {productType === 'MIS'
                    ? 'Open Intraday trades auto square-off at 3:25–3:30 PM IST.'
                    : 'Live execution active till 3:30 PM IST.'}
                </p>
              </div>
            </>
          ) : (
            <>
              <Lock className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">
                  {clockStatus.isPreOpen
                    ? `Pre-Open Session (${clockStatus.timeStr} IST)`
                    : `Market Closed (${clockStatus.timeStr} IST)`}
                </p>
                <p className="text-[11px] opacity-85">
                  Orders execute only during live market hours: <strong>Mon–Fri, 9:15 AM – 3:30 PM</strong>.
                </p>
              </div>
            </>
          )}
        </div>

        {/* ORDER TYPE: MARKET vs LIMIT */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#070709] border border-pink-500/20 text-xs font-bold">
          <button
            type="button"
            onClick={() => setOrderType('MARKET')}
            className={`py-2 rounded-lg transition ${
              orderType === 'MARKET'
                ? 'bg-white/15 text-white'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Market Order
          </button>
          <button
            type="button"
            onClick={() => setOrderType('LIMIT')}
            className={`py-2 rounded-lg transition ${
              orderType === 'LIMIT'
                ? 'bg-orange-500 text-white shadow-orange-glow'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Limit Order
          </button>
        </div>

        {/* QUANTITY & PRICE INPUTS */}
        <div className="grid grid-cols-2 gap-3.5">
          <div>
            <div className="flex justify-between text-xs font-bold text-pink-200 mb-1.5">
              <span>Quantity</span>
              {side === 'SELL' && (activeHolding || activeIntraday) && (
                <span className="text-orange-400">
                  Avail: {productType === 'MIS' ? activeIntraday?.quantity || 0 : activeHolding?.quantity || 0}
                </span>
              )}
            </div>
            <input
              type="number"
              min="1"
              required
              placeholder="0"
              value={quantity}
              onChange={(e) => {
                const val = e.target.value;
                setQuantity(val === '' ? '' : Math.max(0, Number(val)));
              }}
              className="w-full px-3.5 py-3 rounded-xl bg-[#070709] border border-pink-500/35 text-white font-extrabold text-base placeholder-gray-600 focus:outline-none focus:border-pink-400"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-bold text-pink-200 mb-1.5">
              <span>{orderType === 'LIMIT' ? 'Limit Price (₹)' : 'Market Price (₹)'}</span>
            </div>
            {orderType === 'LIMIT' ? (
              <input
                type="number"
                step="0.05"
                required
                value={limitPrice}
                onChange={(e) => setLimitPrice(e.target.value)}
                className="w-full px-3.5 py-3 rounded-xl bg-[#070709] border border-orange-500/55 text-orange-300 font-extrabold text-base focus:outline-none focus:border-orange-400"
              />
            ) : (
              <div className="w-full px-3.5 py-3 rounded-xl bg-[#070709]/70 border border-white/10 text-gray-200 font-extrabold text-base flex items-center justify-between">
                <span>₹{livePrice.toFixed(2)}</span>
                <span className="text-[10px] text-emerald-400 uppercase font-bold">LTP</span>
              </div>
            )}
          </div>
        </div>

        {/* QUICK % ALLOCATION CHIPS */}
        <div className="grid grid-cols-4 gap-2">
          {[25, 50, 75, 100].map((pct) => (
            <button
              key={pct}
              type="button"
              onClick={() => handleQuickPercent(pct)}
              className="py-1.5 rounded-lg bg-white/5 hover:bg-pink-500/20 border border-pink-500/20 text-xs font-bold text-pink-200 transition"
            >
              {pct === 100 ? 'MAX' : `${pct}%`}
            </button>
          ))}
        </div>

        {/* BRACKET STOP-LOSS & TARGET */}
        {side === 'BUY' && (
          <div className="p-3.5 rounded-xl bg-[#070709]/85 border border-pink-500/25 space-y-3">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs font-bold text-pink-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useGtt}
                  onChange={(e) => setUseGtt(e.target.checked)}
                  className="accent-orange-500 rounded"
                />
                <Sliders className="w-3.5 h-3.5 text-orange-400" />
                {productType === 'MIS' ? 'Intraday SL & Target' : 'GTT Bracket (SL & Target)'}
              </label>

              {useGtt && rrRatio && (
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold ${
                    Number(rrRatio) >= 2
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-orange-500/20 text-orange-300'
                  }`}
                >
                  R:R 1:{rrRatio}
                </span>
              )}
            </div>

            {useGtt && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between text-[11px] text-red-400 font-bold mb-1">
                    <span className="flex items-center gap-1">
                      <ShieldAlert className="w-3.5 h-3.5" /> Stop-Loss
                    </span>
                    <span>-₹{maxLossEst}</span>
                  </div>
                  <input
                    type="number"
                    step="0.05"
                    value={stopLoss}
                    onChange={(e) => setStopLoss(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#111116] border border-red-500/35 text-xs font-bold text-white focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] text-emerald-400 font-bold mb-1">
                    <span className="flex items-center gap-1">
                      <Target className="w-3.5 h-3.5" /> Target
                    </span>
                    <span>+₹{maxProfitEst}</span>
                  </div>
                  <input
                    type="number"
                    step="0.05"
                    value={targetPrice}
                    onChange={(e) => setTargetPrice(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#111116] border border-emerald-500/35 text-xs font-bold text-white focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* MARGIN & INDIAN TAXES SUMMARY */}
        <div className="p-3.5 rounded-xl bg-[#070709]/90 border border-white/10 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-400">
              {side === 'BUY'
                ? `Margin Required (${productType === 'MIS' ? '5x Leverage' : '1x Cash'}):`
                : 'Est. Net Credit:'}
            </span>
            <span className="text-base font-extrabold text-white">
              ₹
              {(qtyNum > 0
                ? side === 'BUY'
                  ? actualMarginRequired
                  : chargeData.netAmount
                : 0
              ).toLocaleString('en-IN', {
                minimumFractionDigits: 2,
              })}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowTaxes(!showTaxes)}
            className="w-full flex items-center justify-between text-[11px] text-pink-300/80 hover:text-pink-200 pt-1.5 border-t border-white/5"
          >
            <span>
              Est. Brokerage, STT & Taxes: ₹
              {(qtyNum > 0 ? chargeData.totalCharges : 0).toFixed(2)}
            </span>
            {showTaxes ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {showTaxes && (
            <div className="pt-1.5 space-y-1 text-[10px] text-gray-400 border-t border-white/5">
              <div className="flex justify-between">
                <span>Brokerage ({productType === 'MIS' ? '₹20 or 0.03%' : 'Zero Delivery'}):</span>
                <span className="text-emerald-400">
                  ₹{(qtyNum > 0 ? chargeData.brokerage : 0).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>STT ({productType === 'MIS' ? '0.025% Sell' : '0.1% Buy/Sell'}):</span>
                <span>₹{(qtyNum > 0 ? chargeData.stt : 0).toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Stamp Duty + SEBI + GST:</span>
                <span>
                  ₹
                  {(qtyNum > 0
                    ? chargeData.stampDuty + chargeData.sebiCharges + chargeData.gst
                    : 0
                  ).toFixed(2)}
                </span>
              </div>
              {productType === 'CNC' && side === 'SELL' && (
                <div className="flex justify-between text-orange-300">
                  <span>CDSL DP Charge (Delivery Sell):</span>
                  <span>₹{(qtyNum > 0 ? chargeData.dpCharges : 0).toFixed(2)}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* SUBMIT ORDER BUTTON */}
        <button
          type="submit"
          disabled={qtyNum <= 0 || isTradingClosed}
          className={`w-full py-4 rounded-xl font-extrabold text-sm uppercase tracking-wider text-white transition active:scale-95 shadow-lg disabled:opacity-40 disabled:cursor-not-allowed ${
            side === 'BUY'
              ? 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 shadow-emerald-500/25'
              : 'bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600 shadow-orange-glow'
          }`}
        >
          {isTradingClosed
            ? clockStatus.isPreOpen
              ? 'Pre-Open Session (Opens 9:15 AM)'
              : 'Market Closed (Opens 9:15 AM Mon–Fri)'
            : qtyNum <= 0
            ? 'Enter Quantity to Trade'
            : orderType === 'LIMIT'
            ? `Place ${productType} ${side} Limit (${qtyNum}) @ ₹${Number(limitPrice || livePrice).toFixed(2)}`
            : `${productType} ${side} ${qtyNum} ${symbol} @ Market`}
        </button>
      </form>

      {/* ACTIVE PENDING LIMIT ORDERS QUEUE */}
      {pendingOrders.length > 0 && (
        <div className="p-4 bg-[#070709] border-t border-orange-500/30 space-y-2">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-orange-400 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 animate-spin" />
            Open Limit Orders ({pendingOrders.length})
          </p>
          <div className="space-y-1.5 max-h-28 overflow-y-auto">
            {pendingOrders.map((ord) => (
              <div
                key={ord.id}
                className="flex items-center justify-between px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-xs"
              >
                <div>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-pink-200 mr-1.5 font-bold">
                    {ord.productType}
                  </span>
                  <span
                    className={`font-extrabold mr-1.5 ${
                      ord.side === 'BUY' ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {ord.side}
                  </span>
                  <span className="font-bold text-white">
                    {ord.quantity} {ord.symbol}
                  </span>
                  <span className="text-gray-400 ml-1.5">@ ₹{ord.limitPrice}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingOrders((prev) => prev.filter((p) => p.id !== ord.id))}
                  className="text-gray-400 hover:text-red-400"
                  title="Cancel Limit Order"
                >
                  <XCircle className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}