export function generateCandlesForStock(basePrice, days = 90) {
  const candles = [];
  let currentPrice = basePrice * 0.88;
  const now = new Date();

  for (let i = days; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(now.getDate() - i);
    // Skip weekends
    if (date.getDay() === 0 || date.getDay() === 6) continue;

    const volatility = currentPrice * 0.024;
    const open = Number(currentPrice.toFixed(2));
    const change = (Math.random() - 0.47) * volatility; // Slight upward swing bias
    const close = Number(Math.max(5, open + change).toFixed(2));
    const high = Number((Math.max(open, close) + Math.random() * (volatility * 0.6)).toFixed(2));
    const low = Number((Math.min(open, close) - Math.random() * (volatility * 0.6)).toFixed(2));

    candles.push({
      time: date.toISOString().split('T')[0],
      open,
      high,
      low,
      close,
    });

    currentPrice = close;
  }

  return candles;
}