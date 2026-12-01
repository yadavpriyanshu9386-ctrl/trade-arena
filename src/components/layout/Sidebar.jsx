import { NavLink, useNavigate } from 'react-router-dom';
import {
  Flame,
  CandlestickChart,
  Briefcase,
  Layers,
  Trophy,
  Calculator,
  GraduationCap,
  BellRing,
  Newspaper,
  BookOpen,
  History,
  HelpCircle,
  Mail,
  Sparkles,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { useAuthWallet } from '../../context/AuthWalletContext';
import { NSE_STOCKS } from '../../utils/nseStocksList';

const NAV_ITEMS = [
  {
    to: '/watchlist',
    label: `STOCKS (${NSE_STOCKS.length.toLocaleString('en-IN')}+)`,
    icon: Layers,
    badge: 'ALL NSE/BSE',
  },
  {
    to: '/arena',
    label: 'Trading Arena',
    icon: CandlestickChart,
    badge: 'LIVE',
  },
  {
    to: '/portfolio',
    label: 'My Portfolio',
    icon: Briefcase,
  },
  {
    to: '/pnl-history',
    label: 'Profit / Loss History',
    icon: History,
    badge: 'LEDGER',
  },
  {
    to: '/alerts',
    label: 'Price Alarms',
    icon: BellRing,
  },
  {
    to: '/ai-scanner',
    label: 'AI Stock Scanner',
    icon: Sparkles,
    badge: 'PRO',
  },
  {
    to: '/news',
    label: 'Market Pulse',
    icon: Newspaper,
  },
  {
    to: '/journal',
    label: 'Trade Journal',
    icon: BookOpen,
  },
  {
    to: '/leaderboard',
    label: 'Leaderboard',
    icon: Trophy,
  },
  {
    to: '/calculator',
    label: 'Risk & Charges',
    icon: Calculator,
  },
  {
    to: '/academy',
    label: 'Learn Trading',
    icon: GraduationCap,
  },
  {
    to: '/help',
    label: 'Help Center',
    icon: HelpCircle,
  },
  {
    to: '/contact',
    label: 'Contact Us',
    icon: Mail,
  },
];

export default function Sidebar() {
  const { user, logoutUser } = useAuthWallet();
  const navigate = useNavigate();

  function handleLogout() {
    logoutUser();
    navigate('/');
  }

  return (
    <aside
      style={{ backgroundColor: '#09090e' }}
      className="w-full md:w-64 bg-[#09090e] border-b md:border-b-0 md:border-r border-pink-500/25 flex flex-col justify-between shrink-0 z-30 md:h-screen md:sticky md:top-0"
    >
      <div className="flex flex-col min-h-0 flex-1">
        {/* Brand Header */}
        <div className="p-5 flex items-center gap-3 border-b border-pink-500/20 shrink-0">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-orange-500 via-pink-500 to-amber-400 flex items-center justify-center shadow-orange-glow">
            <Flame className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold tracking-wider leading-none text-gradient-subtle">
              TRADE<span className="text-gradient-primary">ARENA</span>
            </h1>
            <span className="text-[10px] font-bold uppercase tracking-widest text-pink-300/80">
              NSE • BSE Simulator
            </span>
          </div>
        </div>

        {/* Scrollable Navigation Links */}
        <nav className="p-3 flex md:flex-col gap-1.5 overflow-x-auto md:overflow-y-auto flex-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all duration-200 ${
                    isActive
                      ? 'bg-gradient-to-r from-orange-500/25 to-pink-500/25 text-white border border-orange-400/50 shadow-orange-glow'
                      : 'text-gray-400 hover:text-pink-200 hover:bg-white/5 border border-transparent'
                  }`
                }
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 text-orange-400 shrink-0" />
                  {item.label}
                </span>

                {item.badge && (
                  <span className="ml-2 text-[9px] px-1.5 py-0.5 rounded bg-pink-500/20 text-pink-200 border border-pink-400/30 font-extrabold">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Bottom User Card */}
      <div className="p-4 border-t border-pink-500/20 hidden md:block space-y-3 shrink-0">
        <div className="p-3 rounded-xl bg-[#050508] border border-pink-500/25">
          <div className="flex items-center gap-2 text-xs font-extrabold text-pink-200">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="truncate">{user?.username || 'Player'}</span>
          </div>
          <p className="text-[10px] text-gray-400 truncate mt-0.5">{user?.identifier}</p>
        </div>

        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 text-xs font-extrabold transition cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" /> Lock & Exit
        </button>
      </div>
    </aside>
  );
}