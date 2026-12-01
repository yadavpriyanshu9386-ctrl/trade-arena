import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  HelpCircle,
  Search,
  ChevronDown,
  ShieldCheck,
  Clock,
  Zap,
  Coins,
  Receipt,
  Sparkles,
  BookOpen,
  Mail,
  ArrowUpRight,
} from 'lucide-react';

const FAQ_ITEMS = [
  {
    id: 1,
    category: 'Wallet & Account',
    question: '1. Why do I get ₹1,00,000 virtual coins only once per account?',
    answer:
      'TradeArena enforces a strict one-time ₹1,00,000 starter capital grant per verified mobile number or Google ID with zero reset loopholes. This builds real capital-preservation discipline—just like a live NSE/BSE demat account where reckless losses cannot be erased with a reset button.',
  },
  {
    id: 2,
    category: 'Trading Rules',
    question: '2. What is the difference between Delivery (CNC 1x) and Intraday (MIS 5x)?',
    answer:
      'Delivery (CNC 1x) requires 100% full capital and lets you hold shares across days, weeks, or months without auto square-off. Intraday (MIS 5x) gives you 5x margin leverage (e.g., ₹50,000 buying power with ₹10,000 margin) for same-day trades, and all open MIS positions are automatically squared off between 3:25 PM and 3:30 PM IST.',
  },
  {
    id: 3,
    category: 'Risk Management',
    question: '3. How does Automated GTT Stop-Loss & Target execution work?',
    answer:
      'When you enter a Stop-Loss or Target price while placing an order, TradeArena continuously monitors the live NSE/BSE market price. The moment LTP touches or crosses your Stop-Loss or Target level, your position is automatically squared off and logged in your Profit/Loss History.',
  },
  {
    id: 4,
    category: 'Market Timings',
    question: '4. What are the live Indian Stock Market timings on TradeArena?',
    answer:
      'TradeArena follows the official NSE & BSE schedule (Monday to Friday, IST): Pre-Open Session runs from 9:00 AM to 9:15 AM, Live Market Trading runs from 9:15 AM to 3:30 PM, and Post-Market / Weekend hours display the last official closing price.',
  },
  {
    id: 5,
    category: 'Taxes & Charges',
    question: '5. How are STT, Brokerage, GST, and DP charges calculated?',
    answer:
      'Every executed order deducts realistic Indian statutory charges: 0.1% STT on CNC Delivery buy/sell, 0.025% STT on MIS Intraday sell side, ₹20 or 0.03% brokerage (whichever is lower) on MIS, 18% GST on brokerage/exchange fees, and ₹15.93 CDSL DP charge on Delivery sell orders. You can simulate exact net breakeven points anytime in the Risk & Charges tab.',
  },
  {
    id: 6,
    category: 'Charts & Tools',
    question: '6. How do I switch timeframes, line graph, indicators, or % scale on the chart?',
    answer:
      'Inside Trading Arena, use the top chart toolbar to switch between 1m, 5m (default), 10m, 30m, 1h, and 1D candles. You can also toggle between Candlesticks and Line Graph, switch the right price axis between ₹ INR and % Scale, and overlay EMA 20, EMA 50, Bollinger Bands (20,2), and Volume bars.',
  },
  {
    id: 7,
    category: 'Stocks & Search',
    question: '7. How many Indian stocks can I search and trade on TradeArena?',
    answer:
      'You can search and trade over 2,100+ active NSE and BSE listed equities—including Nifty 50 heavyweights, Mid-Caps, Small-Caps, and high-volatility swing stocks—directly from the TopBar search or the STOCKS directory tab.',
  },
  {
    id: 8,
    category: 'AI & Analytics',
    question: '8. How does the AI Stock Scanner & Risk Meter calculate scores?',
    answer:
      'The AI Stock Scanner analyzes historical daily candles to compute 14-day RSI, 20-EMA & 50-EMA trend alignment, daily return volatility (standard deviation), and 52-week range position—generating a 0–100 Risk Score along with Pivot Support, GTT Stop-Loss, and Target 1/Target 2 levels.',
  },
  {
    id: 9,
    category: 'Account Security',
    question: '9. Is my wallet balance and trade progress saved across sessions?',
    answer:
      'Yes. Every trade, active holding, realized P&L entry, and daily net-worth snapshot is synced automatically to the backend and protected by a 256-bit cryptographic session token so no unauthorized user can alter your account.',
  },
  {
    id: 10,
    category: 'Leaderboard & Discipline',
    question: '10. How can I rank higher on the TradeArena Leaderboard?',
    answer:
      'Leaderboard rankings are determined by total net worth (Available Coins + Live Holdings Value). Traders who combine strict 1:2+ Risk-to-Reward setups, GTT Stop-Loss protection, and Trade Journal discipline consistently outperform emotional FOMO traders.',
  },
];

const CATEGORIES = [
  'ALL',
  'Wallet & Account',
  'Trading Rules',
  'Risk Management',
  'Market Timings',
  'Taxes & Charges',
  'Charts & Tools',
];

export default function HelpCenterPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('ALL');
  const [openId, setOpenId] = useState(1);

  const filteredFaqs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return FAQ_ITEMS.filter((item) => {
      const matchesCat = selectedCat === 'ALL' || item.category === selectedCat;
      const matchesQuery =
        !q ||
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [search, selectedCat]);

  return (
    <div className="space-y-6 page-transition">
      {/* Solid-Dark Hero Header */}
      <div
        style={{ backgroundColor: '#09090e' }}
        className="card-3d bg-[#09090e] rounded-3xl p-6 md:p-8 border border-pink-400/35 flex flex-wrap items-center justify-between gap-4 shadow-xl"
      >
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pink-500/15 border border-pink-400/35 text-[11px] font-extrabold text-pink-200">
            <HelpCircle className="w-3.5 h-3.5 text-orange-400" />
            Official Knowledge Base & Trading Rules
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold text-gradient-subtle">
            TradeArena <span className="text-gradient-primary">Help Center & FAQs</span>
          </h2>
          <p className="text-xs md:text-sm text-gray-300 max-w-2xl">
            Everything you need to know about <span className="highlight-badge">CNC & MIS 5x</span>,
            GTT Stop-Loss automation, statutory Indian taxes, and pro chart tools.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/contact')}
          className="px-5 py-3 rounded-xl bg-gradient-to-r from-orange-500 to-pink-500 hover:brightness-110 text-white text-xs font-extrabold uppercase tracking-wider shadow-orange-glow flex items-center gap-2 transition hover:scale-105 cursor-pointer"
        >
          <Mail className="w-4 h-4" />
          Still Need Help? Contact Us
        </button>
      </div>

      {/* 4 Quick Feature Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          style={{ backgroundColor: '#09090e' }}
          className="card-3d bg-[#09090e] p-4 rounded-2xl border border-pink-500/30 space-y-1.5"
        >
          <Coins className="w-5 h-5 text-orange-400" />
          <p className="text-sm font-extrabold text-white">₹1,00,000 Grant</p>
          <p className="text-xs text-gray-400">Strict one-time capital per account</p>
        </div>

        <div
          style={{ backgroundColor: '#09090e' }}
          className="card-3d bg-[#09090e] p-4 rounded-2xl border border-pink-500/30 space-y-1.5"
        >
          <Zap className="w-5 h-5 text-pink-400" />
          <p className="text-sm font-extrabold text-white">MIS 5x Intraday</p>
          <p className="text-xs text-gray-400">Auto square-off at 3:25 PM IST</p>
        </div>

        <div
          style={{ backgroundColor: '#09090e' }}
          className="card-3d bg-[#09090e] p-4 rounded-2xl border border-pink-500/30 space-y-1.5"
        >
          <Clock className="w-5 h-5 text-emerald-400" />
          <p className="text-sm font-extrabold text-white">9:15 AM – 3:30 PM</p>
          <p className="text-xs text-gray-400">Real-time NSE & BSE market clock</p>
        </div>

        <div
          style={{ backgroundColor: '#09090e' }}
          className="card-3d bg-[#09090e] p-4 rounded-2xl border border-pink-500/30 space-y-1.5"
        >
          <Receipt className="w-5 h-5 text-amber-400" />
          <p className="text-sm font-extrabold text-white">Real STT & DP Tax</p>
          <p className="text-xs text-gray-400">Authentic Zerodha/Angel One style charges</p>
        </div>
      </div>

      {/* Search & Category Filter Bar */}
      <div
        style={{ backgroundColor: '#09090e' }}
        className="bg-[#09090e] rounded-2xl p-4 border border-pink-500/30 space-y-3"
      >
        <div className="flex items-center rounded-xl bg-[#050508] border border-pink-500/35 focus-within:border-orange-400 px-4 py-3">
          <Search className="w-4 h-4 text-orange-400 mr-3 shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search FAQs (e.g. GTT, Intraday, STT, 5x margin, chart indicators)..."
            className="w-full bg-transparent text-sm text-white font-semibold placeholder-gray-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCat(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                selectedCat === cat
                  ? 'bg-gradient-to-r from-orange-500 to-pink-500 text-white shadow-orange-glow'
                  : 'bg-[#12121a] text-gray-300 hover:text-white border border-pink-500/20'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* 10 Most Common Questions Accordion List */}
      <div className="space-y-3">
        {filteredFaqs.length === 0 ? (
          <div
            style={{ backgroundColor: '#09090e' }}
            className="bg-[#09090e] rounded-2xl p-8 border border-pink-500/25 text-center text-sm text-gray-300"
          >
            No matching questions found. Try clearing your filter or contact our support desk directly.
          </div>
        ) : (
          filteredFaqs.map((item) => {
            const isExpanded = openId === item.id;
            return (
              <div
                key={item.id}
                style={{ backgroundColor: '#09090e' }}
                className={`rounded-2xl bg-[#09090e] border transition-all overflow-hidden ${
                  isExpanded
                    ? 'border-orange-400/60 shadow-orange-glow'
                    : 'border-pink-500/30 hover:border-pink-400/60'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpenId(isExpanded ? null : item.id)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <div className="space-y-1">
                    <span className="inline-block text-[10px] px-2 py-0.5 rounded bg-pink-500/15 text-pink-300 border border-pink-400/30 font-extrabold uppercase tracking-wider">
                      {item.category}
                    </span>
                    <h3 className="text-sm md:text-base font-extrabold text-white">
                      {item.question}
                    </h3>
                  </div>

                  <ChevronDown
                    className={`w-5 h-5 text-orange-400 shrink-0 transition-transform duration-300 ${
                      isExpanded ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isExpanded && (
                  <div className="px-5 pb-5 pt-1 border-t border-pink-500/15 text-xs md:text-sm text-gray-300 leading-relaxed page-transition">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Bottom Quick-Action Navigation Footer */}
      <div
        style={{ backgroundColor: '#09090e' }}
        className="bg-[#09090e] rounded-3xl p-6 border border-pink-400/35 flex flex-wrap items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/35">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-base font-extrabold text-white">Ready to Practice Risk-Free?</h4>
            <p className="text-xs text-gray-400">
              Jump straight into the live chart terminal or test your charges in the calculator.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => navigate('/academy')}
            className="px-4 py-2.5 rounded-xl bg-[#14141d] hover:bg-pink-500/20 border border-pink-500/35 text-xs font-extrabold text-pink-200 flex items-center gap-1.5 cursor-pointer transition"
          >
            <BookOpen className="w-4 h-4 text-orange-400" />
            Learn Trading Academy
          </button>

          <button
            type="button"
            onClick={() => navigate('/arena')}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-pink-500 text-white text-xs font-extrabold uppercase tracking-wider shadow-orange-glow flex items-center gap-1.5 cursor-pointer transition hover:scale-105"
          >
            <Sparkles className="w-4 h-4" />
            Open Trading Arena
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}