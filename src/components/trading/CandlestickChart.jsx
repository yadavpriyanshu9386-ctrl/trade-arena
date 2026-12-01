import { useEffect, useRef } from 'react';
import {
  createChart,
  ColorType,
  PriceScaleMode,
  CandlestickSeries,
  AreaSeries,
  LineSeries,
  HistogramSeries,
} from 'lightweight-charts';

// Calculate Exponential Moving Average (EMA)
function computeEMA(candles, period) {
  if (!candles || candles.length === 0) return [];
  const k = 2 / (period + 1);
  let ema = candles[0].close;
  return candles.map((c, idx) => {
    if (idx === 0) {
      ema = c.close;
    } else {
      ema = c.close * k + ema * (1 - k);
    }
    return { time: c.time, value: Number(ema.toFixed(2)) };
  });
}

// Calculate Bollinger Bands (20, 2)
function computeBollinger(candles, period = 20, mult = 2) {
  const upper = [];
  const lower = [];
  for (let i = period - 1; i < candles.length; i++) {
    const slice = candles.slice(i - period + 1, i + 1);
    const mean = slice.reduce((acc, c) => acc + c.close, 0) / period;
    const variance =
      slice.reduce((acc, c) => acc + Math.pow(c.close - mean, 2), 0) / period;
    const std = Math.sqrt(variance);
    upper.push({ time: candles[i].time, value: Number((mean + mult * std).toFixed(2)) });
    lower.push({ time: candles[i].time, value: Number((mean - mult * std).toFixed(2)) });
  }
  return { upper, lower };
}

export default function CandlestickChart({
  candles = [],
  chartType = 'CANDLE', // 'CANDLE' | 'LINE'
  priceMode = 'RUPEES', // 'RUPEES' | 'PERCENT'
  indicators = { ema20: true, ema50: false, bb: false, volume: true },
  entryPrice,
  stopLoss,
  targetPrice,
}) {
  const chartContainerRef = useRef(null);
  const chartRef = useRef(null);
  const mainSeriesRef = useRef(null);
  const ema20SeriesRef = useRef(null);
  const ema50SeriesRef = useRef(null);
  const bbUpperRef = useRef(null);
  const bbLowerRef = useRef(null);
  const volumeSeriesRef = useRef(null);
  const priceLinesRef = useRef([]);
  const isDisposedRef = useRef(false);

  // 1. Create / Recreate Chart whenever chartType changes
  useEffect(() => {
    const container = chartContainerRef.current;
    if (!container) return;

    isDisposedRef.current = false;

    const chart = createChart(container, {
      layout: {
        background: { type: ColorType.Solid, color: '#070709' },
        textColor: '#FBCFE8',
      },
      grid: {
        vertLines: { color: 'rgba(244, 114, 182, 0.08)' },
        horzLines: { color: 'rgba(244, 114, 182, 0.08)' },
      },
      width: container.clientWidth || 600,
      height: 410,
      crosshair: {
        vertLine: { color: '#F97316', width: 1, style: 2 },
        horzLine: { color: '#F97316', width: 1, style: 2 },
      },
      timeScale: {
        borderColor: 'rgba(244, 114, 182, 0.25)',
        timeVisible: true,
        secondsVisible: false,
      },
      rightPriceScale: {
        borderColor: 'rgba(244, 114, 182, 0.25)',
        mode:
          priceMode === 'PERCENT'
            ? PriceScaleMode.Percentage
            : PriceScaleMode.Normal,
      },
    });

    // Main Price Series: Candlestick OR Smooth Area/Line Graph
    let mainSeries;
    if (chartType === 'LINE') {
      mainSeries = chart.addSeries(AreaSeries, {
        lineColor: '#F97316',
        topColor: 'rgba(249, 115, 22, 0.38)',
        bottomColor: 'rgba(244, 114, 182, 0.02)',
        lineWidth: 2.5,
      });
    } else {
      mainSeries = chart.addSeries(CandlestickSeries, {
        upColor: '#10B981',
        downColor: '#EF4444',
        borderVisible: false,
        wickUpColor: '#34D399',
        wickDownColor: '#F87171',
      });
    }

    // Indicator 1: EMA 20
    const ema20Series = chart.addSeries(LineSeries, {
      color: '#F472B6',
      lineWidth: 1.8,
      priceLineVisible: false,
      lastValueVisible: false,
    });

    // Indicator 2: EMA 50
    const ema50Series = chart.addSeries(LineSeries, {
      color: '#38BDF8',
      lineWidth: 1.8,
      priceLineVisible: false,
      lastValueVisible: false,
    });

    // Indicator 3: Bollinger Bands (Upper & Lower)
    const bbUpper = chart.addSeries(LineSeries, {
      color: 'rgba(251, 191, 36, 0.75)',
      lineWidth: 1.2,
      lineStyle: 2,
      priceLineVisible: false,
      lastValueVisible: false,
    });
    const bbLower = chart.addSeries(LineSeries, {
      color: 'rgba(251, 191, 36, 0.75)',
      lineWidth: 1.2,
      lineStyle: 2,
      priceLineVisible: false,
      lastValueVisible: false,
    });

    // Indicator 4: Volume Histogram at Bottom
    const volumeSeries = chart.addSeries(HistogramSeries, {
      priceFormat: { type: 'volume' },
      priceScaleId: 'volume_scale',
    });
    chart.priceScale('volume_scale').applyOptions({
      scaleMargins: { top: 0.82, bottom: 0 },
    });

    chartRef.current = chart;
    mainSeriesRef.current = mainSeries;
    ema20SeriesRef.current = ema20Series;
    ema50SeriesRef.current = ema50Series;
    bbUpperRef.current = bbUpper;
    bbLowerRef.current = bbLower;
    volumeSeriesRef.current = volumeSeries;

    const handleResize = () => {
      if (isDisposedRef.current || !chartRef.current || !chartContainerRef.current) return;
      try {
        chartRef.current.applyOptions({ width: chartContainerRef.current.clientWidth });
      } catch {
        // Ignore if disposed
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      isDisposedRef.current = true;
      window.removeEventListener('resize', handleResize);
      try {
        chart.remove();
      } catch {
        // Already disposed
      }
      chartRef.current = null;
      mainSeriesRef.current = null;
      priceLinesRef.current = [];
    };
  }, [chartType]);

  // 2. Toggle Right Price Scale between ₹ Rupees (Normal) and % Percentage
  useEffect(() => {
    if (isDisposedRef.current || !chartRef.current) return;
    try {
      chartRef.current.priceScale('right').applyOptions({
        mode:
          priceMode === 'PERCENT'
            ? PriceScaleMode.Percentage
            : PriceScaleMode.Normal,
      });
    } catch {
      // Ignore if disposed
    }
  }, [priceMode]);

  // 3. Feed Candles + Indicators Data
  useEffect(() => {
    if (isDisposedRef.current || !mainSeriesRef.current || !candles || candles.length === 0) return;

    try {
      if (chartType === 'LINE') {
        mainSeriesRef.current.setData(
          candles.map((c) => ({ time: c.time, value: c.close }))
        );
      } else {
        mainSeriesRef.current.setData(candles);
      }

      // EMA 20
      ema20SeriesRef.current?.setData(
        indicators?.ema20 ? computeEMA(candles, 20) : []
      );

      // EMA 50
      ema50SeriesRef.current?.setData(
        indicators?.ema50 ? computeEMA(candles, 50) : []
      );

      // Bollinger Bands
      if (indicators?.bb && candles.length >= 20) {
        const { upper, lower } = computeBollinger(candles, 20, 2);
        bbUpperRef.current?.setData(upper);
        bbLowerRef.current?.setData(lower);
      } else {
        bbUpperRef.current?.setData([]);
        bbLowerRef.current?.setData([]);
      }

      // Volume Bars
      if (indicators?.volume) {
        volumeSeriesRef.current?.setData(
          candles.map((c) => ({
            time: c.time,
            value: c.volume || 0,
            color:
              c.close >= c.open
                ? 'rgba(16, 185, 129, 0.35)'
                : 'rgba(239, 68, 68, 0.35)',
          }))
        );
      } else {
        volumeSeriesRef.current?.setData([]);
      }

      chartRef.current?.timeScale().fitContent();
    } catch {
      // Ignore mid-unmount
    }
  }, [candles, chartType, indicators]);

  // 4. Draw Avg Buy, GTT Stop-Loss & Target Price Lines
  useEffect(() => {
    if (isDisposedRef.current || !mainSeriesRef.current) return;

    try {
      priceLinesRef.current.forEach((line) => {
        try {
          mainSeriesRef.current?.removePriceLine(line);
        } catch {
          // Ignore stale line
        }
      });
      priceLinesRef.current = [];

      if (entryPrice && Number(entryPrice) > 0) {
        priceLinesRef.current.push(
          mainSeriesRef.current.createPriceLine({
            price: Number(entryPrice),
            color: '#F472B6',
            lineWidth: 2,
            lineStyle: 0,
            axisLabelVisible: true,
            title: 'AVG BUY',
          })
        );
      }

      if (stopLoss && Number(stopLoss) > 0) {
        priceLinesRef.current.push(
          mainSeriesRef.current.createPriceLine({
            price: Number(stopLoss),
            color: '#EF4444',
            lineWidth: 2,
            lineStyle: 2,
            axisLabelVisible: true,
            title: 'GTT SL',
          })
        );
      }

      if (targetPrice && Number(targetPrice) > 0) {
        priceLinesRef.current.push(
          mainSeriesRef.current.createPriceLine({
            price: Number(targetPrice),
            color: '#F97316',
            lineWidth: 2,
            lineStyle: 2,
            axisLabelVisible: true,
            title: 'TARGET',
          })
        );
      }
    } catch {
      // Ignore if disposed
    }
  }, [entryPrice, stopLoss, targetPrice, chartType]);

  return (
    <div
      ref={chartContainerRef}
      className="w-full h-[410px] rounded-xl overflow-hidden border border-pink-500/20"
    />
  );
}