import { useState, useEffect, useCallback } from 'react';
import { NSE_STOCKS } from '../utils/nseStocksList';

export function getIndianMarketStatus() {
  const now = new Date();
  const istString = now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' });
  const istDate = new Date(istString);

  const day = istDate.getDay();
  const hours = istDate.getHours();
  const minutes = istDate.getMinutes();
  const seconds = istDate.getSeconds();
  const totalMinutes = hours * 60 + minutes;

  const formattedTime = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(
    2,
    '0'
  )}:${String(seconds).padStart(2, '0')}`;
  const formattedDay = istDate.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  if (day === 0 || day === 6) {
    return { isOpen: false, session: 'CLOSED', formattedTime, formattedDay };
  }
  if (totalMinutes >= 540 && totalMinutes < 555) {
    return { isOpen: false, session: 'PRE_OPEN', formattedTime, formattedDay };
  }
  if (totalMinutes >= 555 && totalMinutes <= 930) {
    return { isOpen: true, session: 'LIVE', formattedTime, formattedDay };
  }
  return { isOpen: false, session: 'CLOSED', formattedTime, formattedDay };
}

export function useStockData(selectedSymbol, timeframe = '5m') {
  const stockInfo =
    NSE_STOCKS.find((s) => s.symbol === selectedSymbol) || {
      symbol: selectedSymbol || 'TATASTEEL',
      name: `${selectedSymbol || 'TATASTEEL'} Limited`,
      sector: 'NSE Equity',
      exchange: 'NSE',
      basePrice: 0,
    };

  const [candles, setCandles] = useState([]);
  const [livePrice, setLivePrice] = useState(0);
  const [prevClose, setPrevClose] = useState(0);
  const [loadingChart, setLoadingChart] = useState(true);
  const [marketStatus, setMarketStatus] = useState(() => getIndianMarketStatus());
  const [stockMetrics, setStockMetrics] = useState({
    dayHigh: 0,
    dayLow: 0,
    fiftyTwoWeekHigh: 0,
    fiftyTwoWeekLow: 0,
    volume: 0,
  });

  const fetchRealMarketData = useCallback(async () => {
    if (!selectedSymbol) return;
    try {
      const res = await fetch(
        `/api/stock?symbol=${encodeURIComponent(selectedSymbol)}&exchange=${
          stockInfo.exchange
        }&timeframe=${encodeURIComponent(timeframe)}`
      );
      if (!res.ok) return;
      const data = await res.json();

      if (data?.regularMarketPrice) {
        const realPrice = Number(data.regularMarketPrice.toFixed(2));
        const realPrevClose = Number((data.previousClose || realPrice).toFixed(2));

        setLivePrice(realPrice);
        setPrevClose(realPrevClose);
        setStockMetrics({
          dayHigh: Number((data.dayHigh || realPrice).toFixed(2)),
          dayLow: Number((data.dayLow || realPrice).toFixed(2)),
          fiftyTwoWeekHigh: Number((data.fiftyTwoWeekHigh || realPrice * 1.15).toFixed(2)),
          fiftyTwoWeekLow: Number((data.fiftyTwoWeekLow || realPrice * 0.8).toFixed(2)),
          volume: data.volume || 0,
        });

        if (Array.isArray(data.candles) && data.candles.length > 0) {
          const syncedCandles = [...data.candles];
          const last = { ...syncedCandles[syncedCandles.length - 1] };
          last.close = realPrice;
          last.high = Math.max(last.high, realPrice);
          last.low = Math.min(last.low, realPrice);
          syncedCandles[syncedCandles.length - 1] = last;
          setCandles(syncedCandles);
        }
      }
    } catch {
      // Keep last valid snapshot if network hiccups
    } finally {
      setLoadingChart(false);
    }
  }, [selectedSymbol, stockInfo.exchange, timeframe]);

  useEffect(() => {
    setLoadingChart(true);
    setCandles([]);
    fetchRealMarketData();
  }, [fetchRealMarketData]);

  useEffect(() => {
    const clockTimer = setInterval(() => {
      setMarketStatus(getIndianMarketStatus());
    }, 1000);

    const priceTimer = setInterval(() => {
      const current = getIndianMarketStatus();
      if (current.session === 'LIVE' || current.session === 'PRE_OPEN') {
        fetchRealMarketData();
      }
    }, 4000);

    return () => {
      clearInterval(clockTimer);
      clearInterval(priceTimer);
    };
  }, [fetchRealMarketData]);

  const priceChange = prevClose > 0 ? Number((livePrice - prevClose).toFixed(2)) : 0;
  const percentChange =
    prevClose > 0 ? Number(((priceChange / prevClose) * 100).toFixed(2)) : 0;

  return {
    stockInfo,
    candles,
    livePrice,
    prevClose,
    priceChange,
    percentChange,
    marketStatus,
    stockMetrics,
    loadingChart,
  };
}