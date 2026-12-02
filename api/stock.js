export default async function handler(req, res) {
  const {
    symbol = 'TATASTEEL',
    exchange = 'NSE',
    timeframe = '5m',
    interval: rawInterval,
    range: rawRange,
  } = req.query;

  const suffix = exchange === 'BSE' ? '.BO' : '.NS';
  const ticker =
    symbol.endsWith('.NS') || symbol.endsWith('.BO') ? symbol : `${symbol}${suffix}`;

  // Map UI timeframes (1m, 5m, 10m, 30m, 1h, 1d) to valid Yahoo Finance interval & range
  const tfMap = {
    '1m': { interval: '1m', range: '1d' },
    '5m': { interval: '5m', range: '5d' },
    '10m': { interval: '5m', range: '5d' },
    '15m': { interval: '15m', range: '5d' },
    '30m': { interval: '30m', range: '1mo' },
    '1h': { interval: '60m', range: '1mo' },
    '1d': { interval: '1d', range: '6mo' },
  };

  const mapped = tfMap[timeframe] || {
    interval: rawInterval || '5m',
    range: rawRange || '5d',
  };

  try {
    const response = await fetch(
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
        ticker
      )}?interval=${mapped.interval}&range=${mapped.range}`,
      {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        },
      }
    );

    const json = await response.json();
    const result = json?.chart?.result?.[0];

    if (!result) {
      return res.status(404).json({ error: 'Symbol not found' });
    }

    const timestamps = result.timestamp || [];
    const quotes = result.indicators.quote[0];
    const meta = result.meta || {};

    const candles = timestamps
      .map((t, i) => ({
        time:
          mapped.interval === '1d' || mapped.interval === '1wk'
            ? new Date(t * 1000).toISOString().split('T')[0]
            : t,
        open: Number(quotes.open[i]?.toFixed(2)),
        high: Number(quotes.high[i]?.toFixed(2)),
        low: Number(quotes.low[i]?.toFixed(2)),
        close: Number(quotes.close[i]?.toFixed(2)),
      }))
      .filter((c) => c.open && c.high && c.low && c.close);

    // Disable edge caching so live ticks are always fresh
    res.setHeader('Cache-Control', 'no-store, max-age=0');

    res.status(200).json({
      symbol,
      exchange,
      regularMarketPrice: meta.regularMarketPrice,
      previousClose: meta.chartPreviousClose || meta.previousClose,
      dayHigh: meta.regularMarketDayHigh,
      dayLow: meta.regularMarketDayLow,
      fiftyTwoWeekHigh: meta.fiftyTwoWeekHigh,
      fiftyTwoWeekLow: meta.fiftyTwoWeekLow,
      volume: meta.regularMarketVolume,
      candles,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch live market data' });
  }
}