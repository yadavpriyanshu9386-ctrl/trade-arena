export default async function handler(req, res) {
  const { symbol = 'TATASTEEL', exchange = 'NSE', interval = '1d', range = '6mo' } = req.query;
  const suffix = exchange === 'BSE' ? '.BO' : '.NS';
  const ticker = symbol.endsWith('.NS') || symbol.endsWith('.BO') ? symbol : `${symbol}${suffix}`;

  try {
    const response = await fetch(
      `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?interval=${interval}&range=${range}`,
      {
        headers: {
          'User-Agent': 'Mozilla/5.0',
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

    const candles = timestamps
      .map((t, i) => ({
        time:
          interval === '1d' || interval === '1wk'
            ? new Date(t * 1000).toISOString().split('T')[0]
            : t,
        open: Number(quotes.open[i]?.toFixed(2)),
        high: Number(quotes.high[i]?.toFixed(2)),
        low: Number(quotes.low[i]?.toFixed(2)),
        close: Number(quotes.close[i]?.toFixed(2)),
      }))
      .filter((c) => c.open && c.high && c.low && c.close);

    res.status(200).json({
      symbol,
      exchange,
      regularMarketPrice: result.meta.regularMarketPrice,
      previousClose: result.meta.chartPreviousClose,
      candles,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch live market data' });
  }
}