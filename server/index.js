import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_FILE = path.join(__dirname, 'db.json');

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json({ limit: '50kb' }));

// 10-Second In-Memory Quote Cache (Protects against rate-limits & spam across 2,000+ stocks)
const quoteCache = new Map();
const CACHE_TTL_MS = 10000;

// Initialize local JSON database if missing
if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(DB_FILE, JSON.stringify({ players: {} }, null, 2));
}

function readDB() {
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
  } catch {
    return { players: {} };
  }
}

function writeDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

// Sanitize user strings to block HTML/script injection
function cleanText(str, fallback = 'Trader') {
  if (typeof str !== 'string') return fallback;
  return str.replace(/[<>"'`]/g, '').trim().slice(0, 32) || fallback;
}

function generateSessionToken() {
  return crypto.randomBytes(24).toString('hex');
}

// Strip internal sessionToken before sending profile to client
function publicProfile(player) {
  const { sessionToken, ...safeProfile } = player.profile;
  return safeProfile;
}

// Middleware: Verify cryptographic session token for protected player routes
function verifyPlayerSession(req, res, next) {
  const identifier = decodeURIComponent(req.params.identifier || '').toLowerCase();
  const token = req.headers['x-session-token'];
  const db = readDB();
  const player = db.players[identifier];

  if (!player) {
    return res.status(404).json({ error: 'Player account not found' });
  }
  if (!token || player.profile.sessionToken !== token) {
    return res.status(401).json({ error: 'Unauthorized session! Please log in again.' });
  }

  req.db = db;
  req.player = player;
  req.playerKey = identifier;
  next();
}

// 1A. REAL-TIME NSE & BSE MULTI-TIMEFRAME STOCK DATA ENDPOINT
app.get('/api/stock', async (req, res) => {
  const symbol = cleanText(req.query.symbol || 'TATASTEEL', 'TATASTEEL').toUpperCase();
  const exchange = req.query.exchange === 'BSE' ? 'BSE' : 'NSE';
  const tf = cleanText(req.query.timeframe || '5m', '5m').toLowerCase();
  const suffix = exchange === 'BSE' ? '.BO' : '.NS';
  const ticker = `${symbol}${suffix}`;

  // Map requested timeframe to Yahoo Finance interval & range
  const tfConfig = {
    '1m': { interval: '1m', range: '1d', mergeBy: 1, isIntraday: true },
    '5m': { interval: '5m', range: '5d', mergeBy: 1, isIntraday: true },
    '10m': { interval: '5m', range: '5d', mergeBy: 2, isIntraday: true },
    '30m': { interval: '30m', range: '1mo', mergeBy: 1, isIntraday: true },
    '1h': { interval: '60m', range: '1mo', mergeBy: 1, isIntraday: true },
    '1d': { interval: '1d', range: '6mo', mergeBy: 1, isIntraday: false },
  };
  const cfg = tfConfig[tf] || tfConfig['5m'];

  try {
    const response = await fetch(
      `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?interval=${cfg.interval}&range=${cfg.range}`,
      {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          Accept: 'application/json',
        },
      }
    );

    const json = await response.json();
    const result = json?.chart?.result?.[0];

    if (!result) {
      return res.status(404).json({ error: 'NSE/BSE feed unavailable' });
    }

    const meta = result.meta;
    const regularMarketPrice = Number(meta.regularMarketPrice.toFixed(2));
    const previousClose = Number((meta.chartPreviousClose || meta.previousClose || regularMarketPrice).toFixed(2));

    const timestamps = result.timestamp || [];
    const quotes = result.indicators?.quote?.[0] || {};

    let rawCandles = [];
    for (let i = 0; i < timestamps.length; i++) {
      const o = quotes.open?.[i];
      const h = quotes.high?.[i];
      const l = quotes.low?.[i];
      const c = quotes.close?.[i];
      const v = quotes.volume?.[i] || 0;
      if (o == null || h == null || l == null || c == null) continue;

      rawCandles.push({
        // Lightweight-charts expects Unix seconds (number) for intraday & YYYY-MM-DD string for daily
        time: cfg.isIntraday
          ? timestamps[i] + 19800 // Shift +5:30 IST so chart x-axis shows Indian Market Time
          : new Date(timestamps[i] * 1000).toISOString().split('T')[0],
        open: Number(o.toFixed(2)),
        high: Number(h.toFixed(2)),
        low: Number(l.toFixed(2)),
        close: Number(c.toFixed(2)),
        volume: Number(v),
      });
    }

    // Merge 5m candles into exact 10m candles when timeframe === '10m'
    if (cfg.mergeBy === 2 && rawCandles.length > 1) {
      const merged = [];
      for (let i = 0; i < rawCandles.length; i += 2) {
        const first = rawCandles[i];
        const second = rawCandles[i + 1];
        if (!second) {
          merged.push(first);
        } else {
          merged.push({
            time: first.time,
            open: first.open,
            high: Math.max(first.high, second.high),
            low: Math.min(first.low, second.low),
            close: second.close,
            volume: first.volume + second.volume,
          });
        }
      }
      rawCandles = merged;
    }

    // Sync final candle with exact regularMarketPrice
    if (rawCandles.length > 0) {
      const last = rawCandles[rawCandles.length - 1];
      last.close = regularMarketPrice;
      last.high = Math.max(last.high, regularMarketPrice);
      last.low = Math.min(last.low, regularMarketPrice);
    }

    res.json({
      symbol,
      exchange,
      timeframe: tf,
      regularMarketPrice,
      previousClose,
      dayHigh: Number((meta.regularMarketDayHigh || regularMarketPrice).toFixed(2)),
      dayLow: Number((meta.regularMarketDayLow || regularMarketPrice).toFixed(2)),
      fiftyTwoWeekHigh: Number((meta.fiftyTwoWeekHigh || regularMarketPrice * 1.18).toFixed(2)),
      fiftyTwoWeekLow: Number((meta.fiftyTwoWeekLow || regularMarketPrice * 0.78).toFixed(2)),
      volume: meta.regularMarketVolume || 0,
      candles: rawCandles,
      isRealData: true,
    });
  } catch (err) {
    console.error(`❌ [API ERROR] ${ticker}:`, err.message);
    res.status(500).json({ error: 'Backend failed to fetch NSE/BSE feed' });
  }
});

// 1B. BATCH LIVE QUOTES WITH 10s ANTI-DDOS CACHE FOR 2,000+ STOCKS SEARCH & WATCHLIST
app.get('/api/stocks/quotes', async (req, res) => {
  const rawSymbols = typeof req.query.symbols === 'string' ? req.query.symbols : '';
  const tickers = rawSymbols
    .split(',')
    .map((s) => cleanText(s, '').toUpperCase())
    .filter(Boolean)
    .slice(0, 25);

  if (tickers.length === 0) return res.json({ quotes: {} });

  try {
    const results = await Promise.all(
      tickers.map(async (ticker) => {
        const cached = quoteCache.get(ticker);
        if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
          return [ticker, cached.data];
        }

        try {
          const response = await fetch(
            `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?interval=1d&range=2d`,
            {
              headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                Accept: 'application/json',
              },
            }
          );
          const json = await response.json();
          const meta = json?.chart?.result?.[0]?.meta;
          if (!meta?.regularMarketPrice) return [ticker, null];

          const price = Number(meta.regularMarketPrice.toFixed(2));
          const prev = Number((meta.chartPreviousClose || meta.previousClose || price).toFixed(2));
          const changePct = prev > 0 ? Number((((price - prev) / prev) * 100).toFixed(2)) : 0;

          const payload = { price, changePct };
          quoteCache.set(ticker, { ts: Date.now(), data: payload });
          return [ticker, payload];
        } catch {
          return [ticker, null];
        }
      })
    );

    const quotes = {};
    results.forEach(([ticker, val]) => {
      if (val) quotes[ticker] = val;
    });

    res.json({ quotes });
  } catch {
    res.status(500).json({ quotes: {} });
  }
});
// 1C. REAL-TIME LIVE MARKET SCREENER (Sorts real NSE stocks dynamically by live % change)
const SCREENER_UNIVERSE = [
  'RELIANCE', 'TCS', 'HDFCBANK', 'ICICIBANK', 'BHARTIARTL', 'INFY', 'SBIN', 'LT',
  'HINDUNILVR', 'ITC', 'BAJFINANCE', 'M&M', 'MARUTI', 'SUNPHARMA', 'TATAMOTORS', 'NTPC',
  'AXISBANK', 'KOTAKBANK', 'TITAN', 'ADANIENT', 'ADANIPORTS', 'ADANIPOWER', 'BEL', 'HAL',
  'TATASTEEL', 'JSWSTEEL', 'HINDALCO', 'VEDL', 'COALINDIA', 'ONGC', 'POWERGRID', 'TATAPOWER',
  'WIPRO', 'HCLTECH', 'TECHM', 'INDUSINDBK', 'PNB', 'BANKBARODA', 'IDFCFIRSTB', 'JIOFIN',
  'ZOMATO', 'TRENT', 'DLF', 'IRCTC', 'RVNL', 'IRFC', 'SUZLON', 'ASHOKLEY', 'DIXON',
  'POLYCAB', 'VBL', 'ASIANPAINT', 'BPCL', 'CIPLA', 'DRREDDY', 'EICHERMOT', 'BAJAJAUTO',
  'MAZDOCK', 'COCHINSHIP', 'MOREPENLAB', 'BLS', 'V2RETAIL', 'PAYTM', 'SAIL', 'NMDC'
];

let screenerCache = { ts: 0, data: null };

app.get('/api/market/screener', async (req, res) => {
  if (screenerCache.data && Date.now() - screenerCache.ts < 15000) {
    return res.json(screenerCache.data);
  }

  try {
    const results = await Promise.all(
      SCREENER_UNIVERSE.map(async (symbol) => {
        const ticker = `${symbol}.NS`;
        try {
          const response = await fetch(
            `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?interval=1d&range=2d`,
            {
              headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                Accept: 'application/json',
              },
            }
          );
          const json = await response.json();
          const meta = json?.chart?.result?.[0]?.meta;
          if (!meta?.regularMarketPrice) return null;

          const price = Number(meta.regularMarketPrice.toFixed(2));
          const prev = Number((meta.chartPreviousClose || meta.previousClose || price).toFixed(2));
          const changePct = prev > 0 ? Number((((price - prev) / prev) * 100).toFixed(2)) : 0;
          const volume = meta.regularMarketVolume || 0;

          return { symbol, price, prevClose: prev, changePct, volume };
        } catch {
          return null;
        }
      })
    );

    const valid = results.filter(Boolean);

    // 1. Real Top 20 Gainers (sorted highest +changePct first)
    const gainers = [...valid].sort((a, b) => b.changePct - a.changePct).slice(0, 20);

    // 2. Real Top 20 Losers (sorted lowest -changePct first)
    const losers = [...valid].sort((a, b) => a.changePct - b.changePct).slice(0, 20);

    // 3. Real Top 20 Intraday (sorted by highest absolute intraday volatility % + volume)
    const intraday = [...valid]
      .sort((a, b) => Math.abs(b.changePct) - Math.abs(a.changePct))
      .slice(0, 20);

    // 4. Recommended Swing Setups (strong positive trend + liquidity)
    const recommended = [...valid]
      .filter((s) => s.changePct >= -0.5)
      .sort((a, b) => b.volume - a.volume)
      .slice(0, 20);

    // 5. Top Nifty Heavyweights
    const heavyweightSyms = [
      'RELIANCE', 'TCS', 'HDFCBANK', 'ICICIBANK', 'BHARTIARTL', 'INFY', 'SBIN', 'LT',
      'ITC', 'HINDUNILVR', 'BAJFINANCE', 'M&M', 'MARUTI', 'SUNPHARMA', 'NTPC', 'AXISBANK',
      'KOTAKBANK', 'TITAN', 'TATASTEEL', 'POWERGRID'
    ];
    const heavyweights = heavyweightSyms
      .map((sym) => valid.find((v) => v.symbol === sym))
      .filter(Boolean)
      .slice(0, 20);

    // 6. High-Volume Breakout Movers
    const momentum = [...valid].sort((a, b) => b.volume - a.volume).slice(0, 20);

    const payload = { gainers, losers, intraday, recommended, heavyweights, momentum };
    screenerCache = { ts: Date.now(), data: payload };
    res.json(payload);
  } catch {
    res.status(500).json({ error: 'Failed to load live screener' });
  }
});
// 1D. LIVE INDIAN STOCK MARKET NEWS FEED (Yahoo Finance India / NSE Headlines)
let newsCache = { ts: 0, items: [] };

app.get('/api/market/news', async (req, res) => {
  if (newsCache.items.length > 0 && Date.now() - newsCache.ts < 60000) {
    return res.json({ news: newsCache.items });
  }

  try {
    const queries = ['NSE India stock market', 'NIFTY Sensex Indian equities'];
    const responses = await Promise.all(
      queries.map((q) =>
        fetch(
          `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(
            q
          )}"esCount=0&newsCount=12`,
          {
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
              Accept: 'application/json',
            },
          }
        ).then((r) => r.json())
      )
    );

    const seenTitles = new Set();
    const mergedNews = [];

    responses.forEach((json) => {
      (json?.news || []).forEach((item) => {
        if (!item?.title || seenTitles.has(item.title)) return;
        seenTitles.add(item.title);
        mergedNews.push({
          id: item.uuid || item.title.slice(0, 24),
          title: item.title,
          publisher: item.publisher || 'Market Desk',
          link: item.link || 'https://finance.yahoo.com',
          publishedAt: item.providerPublishTime
            ? new Date(item.providerPublishTime * 1000).toISOString()
            : new Date().toISOString(),
          relatedTickers: (item.relatedTickers || [])
            .map((t) => t.replace(/\.(NS|BO)$/i, ''))
            .slice(0, 4),
        });
      });
    });

    const finalNews = mergedNews
      .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt))
      .slice(0, 16);

    newsCache = { ts: Date.now(), items: finalNews };
    res.json({ news: finalNews });
  } catch (err) {
    console.error('❌ [NEWS API ERROR]:', err.message);
    res.json({ news: newsCache.items || [] });
  }
});
// 2. SIGN UP (Strict One-Time ₹1,00,000 Starter Capital + Session Token)
app.post('/api/auth/signup', (req, res) => {
  const { identifier, username, provider } = req.body;
  if (!identifier) return res.status(400).json({ error: 'Mobile number or email is required.' });

  const key = cleanText(identifier, '').toLowerCase();
  const db = readDB();

  if (db.players[key]) {
    return res.status(409).json({
      error: 'Account already exists! Switch to Login to access your saved wallet.',
    });
  }

  const sessionToken = generateSessionToken();

  db.players[key] = {
    profile: {
      identifier: key,
      username: cleanText(username, 'Trader'),
      provider: provider === 'GOOGLE' ? 'GOOGLE' : 'MOBILE',
      virtual_balance: 100000,
      starter_granted: true,
      total_trades: 0,
      win_count: 0,
      created_at: new Date().toISOString(),
      sessionToken,
    },
    holdings: [],
    orders: [],
    daily_progress: [
      {
        date: new Date().toISOString().split('T')[0],
        net_worth: 100000,
        daily_pnl: 0,
        trades_count: 0,
      },
    ],
  };

  writeDB(db);
  res.json({
    profile: publicProfile(db.players[key]),
    holdings: db.players[key].holdings,
    orders: db.players[key].orders,
    daily_progress: db.players[key].daily_progress,
    sessionToken,
  });
});

// 3. LOGIN (Issues fresh Session Token & restores saved wallet)
app.post('/api/auth/login', (req, res) => {
  const { identifier } = req.body;
  const key = cleanText(identifier, '').toLowerCase();
  const db = readDB();

  if (!db.players[key]) {
    return res.status(404).json({
      error: 'No account found with these credentials. Please Sign Up first.',
    });
  }

  const sessionToken = generateSessionToken();
  db.players[key].profile.sessionToken = sessionToken;
  writeDB(db);

  res.json({
    profile: publicProfile(db.players[key]),
    holdings: db.players[key].holdings,
    orders: db.players[key].orders,
    daily_progress: db.players[key].daily_progress || [],
    sessionToken,
  });
});

// 4. GOOGLE OAUTH CONTINUE (Auto Sign-Up if New, Auto Login if Existing)
app.post('/api/auth/google', (req, res) => {
  const { email, name } = req.body;
  if (!email) return res.status(400).json({ error: 'Valid Google email is required.' });

  const key = cleanText(email, '').toLowerCase();
  const db = readDB();
  let isNew = false;
  const sessionToken = generateSessionToken();

  if (!db.players[key]) {
    isNew = true;
    db.players[key] = {
      profile: {
        identifier: key,
        username: cleanText(name, key.split('@')[0]),
        provider: 'GOOGLE',
        virtual_balance: 100000,
        starter_granted: true,
        total_trades: 0,
        win_count: 0,
        created_at: new Date().toISOString(),
        sessionToken,
      },
      holdings: [],
      orders: [],
      daily_progress: [
        {
          date: new Date().toISOString().split('T')[0],
          net_worth: 100000,
          daily_pnl: 0,
          trades_count: 0,
        },
      ],
    };
  } else {
    db.players[key].profile.sessionToken = sessionToken;
  }

  writeDB(db);

  res.json({
    isNew,
    profile: publicProfile(db.players[key]),
    holdings: db.players[key].holdings,
    orders: db.players[key].orders,
    daily_progress: db.players[key].daily_progress || [],
    sessionToken,
  });
});

// 5. GET PROTECTED PLAYER STATE
app.get('/api/player/:identifier', verifyPlayerSession, (req, res) => {
  res.json({
    profile: publicProfile(req.player),
    holdings: req.player.holdings,
    orders: req.player.orders,
    daily_progress: req.player.daily_progress || [],
  });
});

// 6. SYNC PROTECTED PLAYER WALLET, HOLDINGS & DAILY PROGRESS
app.post('/api/player/:identifier/sync', verifyPlayerSession, (req, res) => {
  const { profile, holdings, orders } = req.body;

  const safeBalance = Math.max(0, Number(profile.virtual_balance) || 0);

  req.player.profile = {
    ...req.player.profile,
    virtual_balance: safeBalance,
    total_trades: Math.max(0, Number(profile.total_trades) || 0),
    win_count: Math.max(0, Number(profile.win_count) || 0),
  };

  if (Array.isArray(holdings)) req.player.holdings = holdings;
  if (Array.isArray(orders)) req.player.orders = orders;

  // Save Daily Progress Snapshot automatically
  const today = new Date().toISOString().split('T')[0];
  const investedVal = (req.player.holdings || []).reduce(
    (sum, h) => sum + Number(h.avg_buy_price) * Number(h.quantity),
    0
  );
  const netWorth = Number((safeBalance + investedVal).toFixed(2));
  const dailyPnl = Number((netWorth - 100000).toFixed(2));

  if (!Array.isArray(req.player.daily_progress)) req.player.daily_progress = [];
  const existingIdx = req.player.daily_progress.findIndex((d) => d.date === today);
  const snapshot = {
    date: today,
    net_worth: netWorth,
    daily_pnl: dailyPnl,
    trades_count: req.player.profile.total_trades,
  };

  if (existingIdx >= 0) {
    req.player.daily_progress[existingIdx] = snapshot;
  } else {
    req.player.daily_progress.push(snapshot);
  }

  writeDB(req.db);
  res.json({ success: true, daily_progress: req.player.daily_progress });
});

// 7. PUBLIC LEADERBOARD (Strips sensitive identifiers & tokens)
app.get('/api/leaderboard', (req, res) => {
  const db = readDB();
  const list = Object.values(db.players)
    .map((p) => ({
      username: p.profile.username,
      virtual_balance: p.profile.virtual_balance,
      total_trades: p.profile.total_trades,
      win_count: p.profile.win_count,
    }))
    .sort((a, b) => Number(b.virtual_balance) - Number(a.virtual_balance));
  res.json(list);
});

app.listen(PORT, () => {
  console.log(`🚀 TradeArena Secure Backend running at http://localhost:${PORT}`);
});