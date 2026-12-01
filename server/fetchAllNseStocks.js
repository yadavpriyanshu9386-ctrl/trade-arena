import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT_FILE = path.join(__dirname, '..', 'src', 'utils', 'nseStocksList.js');

// Curated sector map for major NSE/BSE leaders so sector badges stay crisp
const SECTOR_OVERRIDES = {
  TATASTEEL: 'Metals', JSWSTEEL: 'Metals', HINDALCO: 'Metals', VEDL: 'Metals', SAIL: 'Metals', NMDC: 'Metals',
  RELIANCE: 'Energy', ONGC: 'Energy', NTPC: 'Power', POWERGRID: 'Power', TATAPOWER: 'Power', ADANIPOWER: 'Power', SUZLON: 'Renewables',
  HDFCBANK: 'Banking', ICICIBANK: 'Banking', SBIN: 'Banking', AXISBANK: 'Banking', KOTAKBANK: 'Banking', INDUSINDBK: 'Banking', PNB: 'Banking', BANKBARODA: 'Banking', IDFCFIRSTB: 'Banking',
  TCS: 'IT', INFY: 'IT', WIPRO: 'IT', HCLTECH: 'IT', TECHM: 'IT', LTIM: 'IT',
  TATAMOTORS: 'Auto', MARUTI: 'Auto', 'M&M': 'Auto', BAJAJAUTO: 'Auto', ASHOKLEY: 'Auto', EICHERMOT: 'Auto', TVSMOTOR: 'Auto',
  SUNPHARMA: 'Pharma', CIPLA: 'Pharma', DRREDDY: 'Pharma', DIVISLAB: 'Pharma', MOREPENLAB: 'Pharma', LUPIN: 'Pharma',
  HAL: 'Defence', BEL: 'Defence', MAZDOCK: 'Defence', BDL: 'Defence', COCHINSHIP: 'Defence',
  ZOMATO: 'Consumer Tech', PAYTM: 'Fintech', JIOFIN: 'Financials', BAJFINANCE: 'NBFC', BAJAJFINSV: 'NBFC', IRCTC: 'Railways', RVNL: 'Railways', IRFC: 'Railways',
  ITC: 'FMCG', HINDUNILVR: 'FMCG', NESTLEIND: 'FMCG', BRITANNIA: 'FMCG', VBL: 'Beverages', TITAN: 'Consumer', TRENT: 'Retail', V2RETAIL: 'Retail',
  LT: 'Infra', DLF: 'Real Estate', ADANIENT: 'Conglomerate', ADANIPORTS: 'Ports', BHARTIARTL: 'Telecom',
  BLSPOLYMERS: 'Chemicals', BLS: 'Services', DIXON: 'Electronics', POLYCAB: 'Cables',
};

// Popular BSE-listed equities to include alongside all NSE equities
const BSE_EXTRAS = [
  { symbol: 'SENSEX', name: 'S&P BSE Sensex Index Benchmark', sector: 'Index', exchange: 'BSE', basePrice: 80250 },
  { symbol: 'BLSPOLYMERS', name: 'BLS Polymers Limited', sector: 'Chemicals', exchange: 'BSE', basePrice: 145 },
  { symbol: 'WAAREEENER', name: 'Waaree Energies Limited', sector: 'Renewables', exchange: 'BSE', basePrice: 2680 },
  { symbol: 'OLAELEC', name: 'Ola Electric Mobility Limited', sector: 'EV & Auto', exchange: 'BSE', basePrice: 88 },
  { symbol: 'SWIGGY', name: 'Swiggy Limited', sector: 'Consumer Tech', exchange: 'BSE', basePrice: 465 },
  { symbol: 'HYUNDAI', name: 'Hyundai Motor India Limited', sector: 'Auto', exchange: 'BSE', basePrice: 1840 },
];

function parseCsvLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

async function generateAllIndianStocks() {
  console.log('📡 Fetching complete Indian Stock Market (NSE Equity Master List)...');

  try {
    const response = await fetch('https://nsearchives.nseindia.com/content/equities/EQUITY_L.csv', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        Accept: 'text/csv,text/plain,*/*',
      },
    });

    if (!response.ok) {
      throw new Error(`NSE Archive responded with status ${response.status}`);
    }

    const csvText = await response.text();
    const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);

    const stocksMap = new Map();

    // Skip header row (index 0): SYMBOL, NAME OF COMPANY, SERIES, DATE OF LISTING, PAID UP VALUE, MARKET LOT, ISIN NUMBER, FACE VALUE
    for (let i = 1; i < lines.length; i++) {
      const cols = parseCsvLine(lines[i]);
      const symbol = (cols[0] || '').toUpperCase().trim();
      const companyName = (cols[1] || '').trim();
      const series = (cols[2] || '').toUpperCase().trim();

      // Include active EQ, BE, BZ, SM series stocks
      if (!symbol || !companyName || !['EQ', 'BE', 'BZ', 'SM'].includes(series)) continue;

      stocksMap.set(symbol, {
        symbol,
        name: companyName,
        sector: SECTOR_OVERRIDES[symbol] || 'NSE Equity',
        exchange: 'NSE',
        basePrice: 250, // Overridden dynamically by real live NSE LTP on fetch
      });
    }

    // Merge BSE extras
    BSE_EXTRAS.forEach((bseItem) => {
      if (!stocksMap.has(bseItem.symbol)) {
        stocksMap.set(bseItem.symbol, bseItem);
      }
    });

    const finalStocks = Array.from(stocksMap.values());

    if (finalStocks.length < 500) {
      throw new Error('Parsed fewer than 500 stocks; aborting overwrite to protect existing list.');
    }

    const fileContent = `// Auto-generated Indian Stock Market Master Directory (${finalStocks.length} Active NSE & BSE Equities)
// Generated on: ${new Date().toISOString()}

export const NSE_STOCKS = ${JSON.stringify(finalStocks, null, 2)};
`;

    fs.writeFileSync(OUTPUT_FILE, fileContent, 'utf-8');
    console.log(`✅ SUCCESS! Saved ${finalStocks.length} Indian Stocks (NSE + BSE) to src/utils/nseStocksList.js`);
  } catch (err) {
    console.error('❌ Fetch error:', err.message);
    console.log('💡 Tip: Check internet connection and run: node server/fetchAllNseStocks.js');
  }
}

generateAllIndianStocks();