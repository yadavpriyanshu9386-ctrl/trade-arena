import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Flame,
  Play,
  ShieldCheck,
  TrendingUp,
  Coins,
  Radio,
  Cpu,
  Code2,
  ArrowRight,
  Layers,
  Target,
  Lock,
  Sparkles,
  BarChart3,
} from 'lucide-react';
import Dynamic3DBackground from '../components/ui/Dynamic3DBackground';
import { useAuthWallet } from '../context/AuthWalletContext';
import { getIndianMarketStatus } from '../hooks/useStockData';

export default function LandingPage() {
  const navigate = useNavigate();
  const { user } = useAuthWallet();

  // Real Live TATASTEEL.NS State from Express Backend (/api/stock)
  const [tataPrice, setTataPrice] = useState(149.85);
  const [tataPrevClose, setTataPrevClose] = useState(147.2);
  const [marketStatus, setMarketStatus] = useState(() => getIndianMarketStatus());
  const [bars, setBars] = useState([
    { open: 144, close: 146, high: 147, low: 143 },
    { open: 146, close: 145, high: 147, low: 144 },
    { open: 145, close: 148, high: 149, low: 144.5 },
    { open: 148, close: 147.2, high: 149.5, low: 146.8 },
    { open: 147.2, close: 150.4, high: 151, low: 147 },
    { open: 150.4, close: 149.1, high: 151.2, low: 148.5 },
    { open: 149.1, close: 152.3, high: 153, low: 148.9 },
    { open: 152.3, close: 151.5, high: 153.4, low: 150.8 },
    { open: 151.5, close: 154.2, high: 155, low: 151.2 },
    { open: 154.2, close: 149.85, high: 155.2, low: 149.2 },
  ]);

  const fetchLiveTataSteel = useCallback(async () => {
    try {
      const res = await fetch('/api/stock?symbol=TATASTEEL&exchange=NSE');
      if (!res.ok) return;
      const data = await res.json();

      if (data?.regularMarketPrice) {
        setTataPrice(data.regularMarketPrice);
        if (data.previousClose) setTataPrevClose(data.previousClose);

        if (Array.isArray(data.candles) && data.candles.length >= 10) {
          setBars(data.candles.slice(-10));
        }
      }
    } catch {
      // Keep last known valid NSE price if backend is temporarily unreachable
    }
  }, []);

  // Initial real fetch + Live polling ONLY during NSE Pre-Open & Live Market Hours
  useEffect(() => {
    fetchLiveTataSteel();

    const interval = setInterval(() => {
      const status = getIndianMarketStatus();
      setMarketStatus(status);
      if (status.session === 'LIVE' || status.session === 'PRE_OPEN') {
        fetchLiveTataSteel();
      }
    }, 4000);

    return () => clearInterval(interval);
  }, [fetchLiveTataSteel]);

  function handlePlayNow() {
    if (user) {
      navigate('/arena');
    } else {
      navigate('/auth');
    }
  }

  const priceDiff = Number((tataPrice - tataPrevClose).toFixed(2));
  const pctDiff =
    tataPrevClose > 0 ? Number(((priceDiff / tataPrevClose) * 100).toFixed(2)) : 0;

  // Dynamic candlestick scaling based on real TATASTEEL candle range
  const minVal = Math.min(...bars.map((b) => b.low));
  const maxVal = Math.max(...bars.map((b) => b.high));
  const span = Math.max(0.5, maxVal - minVal);

  const suggestedTarget = (tataPrice * 1.045).toFixed(2);
  const suggestedSl = (tataPrice * 0.97).toFixed(2);

  return (
    <div className="relative min-h-screen text-pink-100 overflow-x-hidden pb-32 page-transition">
      {/* Interactive 3D Floating Candlesticks & Particle Canvas */}
      <Dynamic3DBackground />

      {/* Top Glass Navigation Bar */}
      <nav className="sticky top-0 z-30 glass-panel border-b border-pink-500/25 px-5 md:px-12 py-4 flex items-center justify-between transition-all duration-300">
        <div className="flex items-center gap-3 group cursor-pointer" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
          <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-orange-500 via-pink-500 to-amber-400 flex items-center justify-center shadow-orange-glow group-hover:scale-105 transition-transform">
            <Flame className="w-6 h-6 text-white" />
          </div>
          <div>
            <span className="text-xl font-extrabold tracking-wider text-gradient-subtle">
              TRADE<span className="text-gradient-primary">ARENA</span>
            </span>
            <p className="text-[10px] uppercase tracking-widest text-pink-300/75 font-semibold">
              India's Risk-Free NSE Simulator
            </p>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-8 text-xs font-extrabold uppercase tracking-wider text-pink-200/80">
          <a href="#about" className="hover:text-orange-400 transition-colors">
            About Platform
          </a>
          <a href="#features" className="hover:text-orange-400 transition-colors">
            Core Engine
          </a>
          <a href="#developer" className="hover:text-orange-400 transition-colors">
            Developer
          </a>
        </div>

        <button
          onClick={handlePlayNow}
          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 text-white text-xs font-extrabold uppercase tracking-wider shadow-orange-glow flex items-center gap-2 transition-all hover:scale-105 active:scale-95"
        >
          <Play className="w-3.5 h-3.5 fill-white" />
          {user ? 'Enter Arena' : 'Play Now'}
        </button>
      </nav>

      {/* HERO SECTION: Left Value Proposition + Right Live TATASTEEL.NS Chart Card */}
      <section className="relative z-10 max-w-7xl mx-auto px-5 md:px-12 pt-12 md:pt-20 pb-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-pink-500/15 border border-pink-400/40 text-xs font-extrabold text-pink-200 shadow-pink-glow">
            <Sparkles className="w-3.5 h-3.5 text-orange-400 animate-pulse" />
            <span className="text-gradient-subtle">
              105+ Real NSE & BSE Stocks • Zero Financial Risk
            </span>
          </div>

          <h1 className="text-4xl md:text-6xl font-extrabold leading-tight tracking-tight">
            <span className="text-gradient-subtle">Master Indian Stock Trading</span> <br />
            <span className="text-gradient-primary">Without Losing ₹1</span>
          </h1>

          <p className="text-sm md:text-base text-gray-300 leading-relaxed max-w-2xl">
            <span className="highlight-badge">TradeArena</span> is a professional-grade Indian equity
            simulation platform engineered to teach beginners and retail traders{' '}
            <span className="text-pink-300 font-bold">technical chart reading</span>,{' '}
            <span className="text-orange-300 font-bold">Intraday MIS 5x leverage</span>,{' '}
            <span className="text-emerald-300 font-bold">automated GTT Stop-Loss</span>, and{' '}
            <span className="text-amber-300 font-bold">capital discipline</span> using live exchange
            feeds—with zero real-money risk.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              onClick={handlePlayNow}
              className="px-8 py-4 rounded-2xl bg-gradient-to-r from-orange-500 via-pink-500 to-amber-500 hover:brightness-110 text-white font-extrabold text-sm md:text-base tracking-wide shadow-orange-glow flex items-center gap-3 transition-all transform hover:scale-105 active:scale-95"
            >
              <Play className="w-5 h-5 fill-white" />
              {user ? 'RESUME YOUR ARENA SESSION' : 'PLAY NOW WITH ₹1,00,000 COINS'}
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>

          {/* 3D Animated Trust Metrics */}
          <div className="grid grid-cols-3 gap-4 pt-4 max-w-xl">
            <div className="card-3d p-4 rounded-2xl bg-[#070709]/85 border border-pink-500/25">
              <p className="text-lg md:text-2xl font-extrabold text-gradient-primary">₹1,00,000</p>
              <p className="text-[11px] text-gray-400 font-semibold mt-0.5">
                One-Time Starter Capital
              </p>
            </div>
            <div className="card-3d p-4 rounded-2xl bg-[#070709]/85 border border-pink-500/25">
              <p className="text-lg md:text-2xl font-extrabold text-gradient-primary">105+</p>
              <p className="text-[11px] text-gray-400 font-semibold mt-0.5">
                Live NSE & BSE Equities
              </p>
            </div>
            <div className="card-3d p-4 rounded-2xl bg-[#070709]/85 border border-pink-500/25">
              <p className="text-lg md:text-2xl font-extrabold text-gradient-primary">Real STT</p>
              <p className="text-[11px] text-gray-400 font-semibold mt-0.5">
                Authentic Tax & DP Engine
              </p>
            </div>
          </div>
        </div>

        {/* Right: Real-Time TATASTEEL.NS Live Candlestick Preview Card */}
        <div className="lg:col-span-5">
          <div className="card-3d glass-panel rounded-3xl p-6 border border-pink-400/40 shadow-pink-glow relative overflow-hidden">
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-extrabold text-gradient-subtle">TATASTEEL.NS</span>
                  {marketStatus.session === 'LIVE' ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-extrabold flex items-center gap-1">
                      <Radio className="w-3 h-3 animate-ping" /> LIVE NSE
                    </span>
                  ) : marketStatus.session === 'PRE_OPEN' ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-extrabold">
                      PRE-OPEN
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full bg-pink-500/20 text-pink-300 border border-pink-400/40 text-[10px] font-extrabold flex items-center gap-1">
                      <Lock className="w-3 h-3" /> NSE CLOSE
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-400 mt-0.5">
                  Tata Steel Ltd • National Stock Exchange
                </p>
              </div>

              <div className="text-right">
                <p className="text-2xl md:text-3xl font-extrabold text-gradient-primary">
                  ₹{tataPrice.toFixed(2)}
                </p>
                <p
                  className={`text-xs font-extrabold ${
                    priceDiff >= 0 ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {priceDiff >= 0 ? '+' : ''}
                  {priceDiff} ({pctDiff}%)
                </p>
              </div>
            </div>

            {/* Real TATASTEEL Candlestick Visualizer */}
            <div className="h-56 rounded-2xl bg-[#070709]/95 border border-pink-500/25 p-4 flex items-end justify-between gap-2.5 relative">
              {/* Target & Stop-Loss Guide Lines */}
              <div className="absolute left-3 right-3 top-7 border-t border-dashed border-orange-500/60 flex justify-end">
                <span className="text-[9px] bg-orange-500/20 text-orange-300 border border-orange-500/30 px-2 py-0.5 rounded -mt-3 font-bold">
                  TARGET ₹{suggestedTarget}
                </span>
              </div>
              <div className="absolute left-3 right-3 bottom-7 border-t border-dashed border-red-500/60 flex justify-end">
                <span className="text-[9px] bg-red-500/20 text-red-300 border border-red-500/30 px-2 py-0.5 rounded -mt-3 font-bold">
                  GTT SL ₹{suggestedSl}
                </span>
              </div>

              {bars.map((bar, idx) => {
                const isBullish = bar.close >= bar.open;
                const heightPct = Math.max(
                  16,
                  Math.min(86, ((bar.close - minVal) / span) * 75 + 15)
                );
                return (
                  <div key={idx} className="flex-1 flex flex-col items-center justify-end h-full group">
                    <div
                      className={`w-0.5 h-3 transition-all ${
                        isBullish ? 'bg-pink-400' : 'bg-orange-500'
                      }`}
                    />
                    <div
                      style={{ height: `${heightPct}%` }}
                      title={`Close: ₹${bar.close}`}
                      className={`w-full max-w-[18px] rounded-sm transition-all duration-500 group-hover:scale-110 ${
                        isBullish
                          ? 'bg-gradient-to-t from-pink-500 to-pink-300 shadow-pink-glow'
                          : 'bg-gradient-to-t from-orange-600 to-orange-400 shadow-orange-glow'
                      }`}
                    />
                  </div>
                );
              })}
            </div>

            <div className="mt-4 flex items-center justify-between text-[11px] text-pink-200/80 font-semibold">
              <span>Pre-Open: 9:00–9:15 AM IST</span>
              <span className="text-orange-400 font-extrabold">Live Market: 9:15 AM–3:30 PM</span>
            </div>
          </div>
        </div>
      </section>

      {/* ABOUT US SECTION */}
      <section id="about" className="relative z-10 max-w-7xl mx-auto px-5 md:px-12 py-10">
        <div className="card-3d glass-panel rounded-3xl p-7 md:p-10 border border-pink-400/30">
          <div className="max-w-3xl space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-orange-500/20 text-orange-300 text-xs font-extrabold uppercase tracking-wider border border-orange-500/35">
              <BarChart3 className="w-3.5 h-3.5" /> About TradeArena
            </span>
            <h2 className="text-2xl md:text-4xl font-extrabold text-gradient-subtle">
              Why Was <span className="text-gradient-primary">TradeArena</span> Built?
            </h2>
            <p className="text-sm md:text-base text-gray-300 leading-relaxed">
              Every year, thousands of new retail traders enter the Indian stock market without
              understanding <span className="highlight-badge">price action</span>,{' '}
              <span className="highlight-badge">Stop-Loss discipline</span>, or{' '}
              <span className="highlight-badge">statutory brokerage & taxes</span>—resulting in
              avoidable capital losses. <strong className="text-pink-300">TradeArena</strong> bridges
              this gap by combining <strong className="text-white">real NSE & BSE market data</strong>{' '}
              with a strict <strong className="text-orange-300">₹1,00,000 one-time virtual wallet</strong>,
              empowering learners to test swing and intraday strategies in real market conditions
              before risking real savings.
            </p>
          </div>

          {/* 3 Core Architectural Pillars */}
          <div id="features" className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
            <div className="card-3d p-6 rounded-2xl bg-[#070709]/90 border border-pink-500/25 space-y-3">
              <div className="p-3 rounded-xl bg-pink-500/15 text-pink-400 w-fit border border-pink-400/30">
                <TrendingUp className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-extrabold text-gradient-subtle">
                Authentic NSE & BSE Schedule
              </h3>
              <p className="text-xs text-gray-400 leading-relaxed">
                Strictly synchronized with Indian Standard Time:{' '}
                <span className="text-amber-300 font-bold">9:00–9:15 AM Pre-Open</span>,{' '}
                <span className="text-emerald-300 font-bold">9:15 AM–3:30 PM Live Feed</span>, and
                frozen closing prices after hours with zero artificial ticks.
              </p>
            </div>

            <div className="card-3d p-6 rounded-2xl bg-[#070709]/90 border border-pink-500/25 space-y-3">
              <div className="p-3 rounded-xl bg-orange-500/15 text-orange-400 w-fit border border-orange-400/30">
                <Target className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-extrabold text-gradient-subtle">
                Delivery (CNC) & Intraday (MIS 5x)
              </h3>
              <p className="text-xs text-gray-400 leading-relaxed">
                Practice multi-day swing positions with <span className="text-pink-300 font-bold">GTT Stop-Loss & Target</span>{' '}
                or high-speed Intraday trades with <span className="text-orange-300 font-bold">5x leverage</span>{' '}
                and automated 3:25–3:30 PM IST square-off.
              </p>
            </div>

            <div className="card-3d p-6 rounded-2xl bg-[#070709]/90 border border-pink-500/25 space-y-3">
              <div className="p-3 rounded-xl bg-emerald-500/15 text-emerald-400 w-fit border border-emerald-400/30">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-extrabold text-gradient-subtle">
                Real Taxes & Anti-Cheat Wallet
              </h3>
              <p className="text-xs text-gray-400 leading-relaxed">
                Every order deducts real <span className="text-emerald-300 font-bold">STT, Stamp Duty, GST, and CDSL DP fees</span>.
                Your ₹1,00,000 capital cannot be reset—building genuine risk management habits.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* DEVELOPER & ARCHITECT CREDIT SECTION (PRIYANSHU KUMAR) */}
      <section id="developer" className="relative z-10 max-w-7xl mx-auto px-5 md:px-12 py-8">
        <div className="card-3d glass-panel rounded-3xl p-7 md:p-9 border border-orange-500/40 shadow-orange-glow flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-start md:items-center gap-5">
            <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-pink-500 via-orange-500 to-amber-400 flex items-center justify-center text-white font-extrabold text-2xl shrink-0 shadow-pink-glow">
              PK
            </div>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-0.5 rounded-full bg-pink-500/20 text-pink-300 border border-pink-400/30 text-[10px] font-extrabold uppercase tracking-wider">
                  Creator & Full-Stack Architect
                </span>
                <span className="flex items-center gap-1 text-xs text-orange-400 font-extrabold">
                  <Code2 className="w-3.5 h-3.5" /> Engineered in India
                </span>
              </div>
              <h3 className="text-2xl md:text-3xl font-extrabold text-gradient-subtle tracking-wide">
                Designed & Developed by{' '}
                <span className="text-gradient-primary">PRIYANSHU KUMAR</span>
              </h3>
              <p className="text-xs md:text-sm text-gray-300 max-w-2xl leading-relaxed">
                Crafted with <span className="text-pink-300 font-bold">React</span>,{' '}
                <span className="text-orange-300 font-bold">Three.js 3D WebGL</span>,{' '}
                <span className="text-amber-300 font-bold">TradingView Lightweight Charts</span>, and{' '}
                <span className="text-emerald-300 font-bold">Node.js Real-Time Market APIs</span>—to
                make financial literacy practical, visual, and completely risk-free.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 shrink-0 w-full md:w-auto">
            <div className="px-4 py-2.5 rounded-xl bg-[#070709] border border-pink-500/30 text-xs text-pink-200 font-bold flex items-center gap-2">
              <Cpu className="w-4 h-4 text-orange-400" /> 3D WebGL + Live NSE Engine
            </div>
            <div className="px-4 py-2.5 rounded-xl bg-[#070709] border border-pink-500/30 text-xs text-pink-200 font-bold flex items-center gap-2">
              <Layers className="w-4 h-4 text-pink-400" /> Full-Stack Trading Terminal
            </div>
          </div>
        </div>
      </section>

      {/* FLOATING & HIGHLIGHTED "PLAY NOW" BUTTON */}
      <div className="fixed bottom-6 right-6 left-6 md:left-auto z-50 flex justify-center float-cta">
        <button
          onClick={handlePlayNow}
          className="group relative flex items-center gap-3 px-8 py-4 rounded-full bg-gradient-to-r from-orange-500 via-pink-500 to-amber-500 text-white font-extrabold text-sm md:text-base tracking-wider uppercase shadow-[0_0_35px_rgba(249,115,22,0.8)] border-2 border-pink-200/70 hover:scale-105 active:scale-95 transition-all"
        >
          <span className="h-8 w-8 rounded-full bg-white text-orange-600 flex items-center justify-center shadow-md group-hover:rotate-12 transition-transform">
            <Play className="w-4 h-4 fill-orange-600 ml-0.5" />
          </span>
          <span>{user ? 'Resume Trading Arena' : 'Play Now — Start Free'}</span>
          <Coins className="w-5 h-5 text-yellow-200" />
        </button>
      </div>
    </div>
  );
}