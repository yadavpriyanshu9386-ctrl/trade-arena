import { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import { AuthWalletProvider, useAuthWallet } from './context/AuthWalletContext';
import Dynamic3DBackground from './components/ui/Dynamic3DBackground';
import Sidebar from './components/layout/Sidebar';
import TopBar from './components/layout/TopBar';
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import WatchlistPage from './pages/WatchlistPage';
import ArenaDashboard from './pages/ArenaDashboard';
import PortfolioPage from './pages/PortfolioPage';
import PnlHistoryPage from './pages/PnlHistoryPage';
import PriceAlertsPage from './pages/PriceAlertsPage';
import AiScannerPage from './pages/AiScannerPage';
import MarketNewsPage from './pages/MarketNewsPage';
import TradeJournalPage from './pages/TradeJournalPage';
import LeaderboardPage from './pages/LeaderboardPage';
import CalculatorPage from './pages/CalculatorPage';
import AcademyPage from './pages/AcademyPage';
import HelpCenterPage from './pages/HelpCenterPage';
import ContactUsPage from './pages/ContactUsPage';

function ToastNotification() {
  const { toast } = useAuthWallet();
  if (!toast) return null;

  const styles =
    toast.type === 'success'
      ? 'border-emerald-400/60 text-emerald-200'
      : toast.type === 'error'
      ? 'border-red-400/60 text-red-200'
      : 'border-orange-400/60 text-pink-100';

  const Icon =
    toast.type === 'success'
      ? CheckCircle2
      : toast.type === 'error'
      ? AlertTriangle
      : Info;

  return (
    <div
      style={{ backgroundColor: '#09090e' }}
      className={`fixed bottom-5 right-5 z-[9999] max-w-sm px-4 py-3.5 rounded-2xl bg-[#09090e] border-2 ${styles} shadow-[0_20px_50px_rgba(0,0,0,0.95)] flex items-center gap-3 page-transition`}
    >
      <Icon className="w-5 h-5 shrink-0 text-orange-400" />
      <p className="text-xs font-extrabold leading-snug">{toast.message}</p>
    </div>
  );
}

function ProtectedShell({ selectedSymbol, setSelectedSymbol }) {
  const { user, loading } = useAuthWallet();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#070709] text-pink-200 font-extrabold text-sm">
        Unlocking Encrypted TradeArena Session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  return (
    <div className="relative min-h-screen flex flex-col md:flex-row text-white overflow-x-hidden">
      <Dynamic3DBackground />

      {/* Left Sidebar Navigation (All 13 Complete Modules) */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar selectedSymbol={selectedSymbol} onSelectSymbol={setSelectedSymbol} />

        <main
          key={location.pathname}
          className="flex-1 p-4 md:p-6 max-w-7xl w-full mx-auto page-transition"
        >
          <Routes>
            {/* 1. STOCKS Directory (2,100+ NSE & BSE Equities) */}
            <Route
              path="/watchlist"
              element={<WatchlistPage onSelectSymbol={setSelectedSymbol} />}
            />

            {/* 2. Trading Arena (Live Multi-Timeframe Chart & Order Terminal) */}
            <Route
              path="/arena"
              element={
                <ArenaDashboard
                  selectedSymbol={selectedSymbol}
                  onSelectSymbol={setSelectedSymbol}
                />
              }
            />

            {/* 3. My Portfolio & Net Worth */}
            <Route
              path="/portfolio"
              element={<PortfolioPage onSelectSymbol={setSelectedSymbol} />}
            />

            {/* 4. Profit / Loss History & Tax Ledger */}
            <Route
              path="/pnl-history"
              element={<PnlHistoryPage onSelectSymbol={setSelectedSymbol} />}
            />

            {/* 5. Real-Time Price Alarms & Sound Chimes */}
            <Route
              path="/alerts"
              element={<PriceAlertsPage onSelectSymbol={setSelectedSymbol} />}
            />

            {/* 6. AI Stock Scanner & Volatility Risk Meter */}
            <Route
              path="/ai-scanner"
              element={<AiScannerPage onSelectSymbol={setSelectedSymbol} />}
            />

            {/* 7. Live Market Pulse & Tomorrow's Spotlight */}
            <Route
              path="/news"
              element={<MarketNewsPage onSelectSymbol={setSelectedSymbol} />}
            />

            {/* 8. Personal Trade Journal & Discipline Tracker */}
            <Route
              path="/journal"
              element={<TradeJournalPage onSelectSymbol={setSelectedSymbol} />}
            />

            {/* 9. Global Leaderboard */}
            <Route path="/leaderboard" element={<LeaderboardPage />} />

            {/* 10. Risk, Margin & Statutory Charges Calculator */}
            <Route path="/calculator" element={<CalculatorPage />} />

            {/* 11. Learn Trading Academy */}
            <Route path="/academy" element={<AcademyPage />} />

            {/* 12. Help Center & 10 Most Common FAQs */}
            <Route path="/help" element={<HelpCenterPage />} />

            {/* 13. Contact Us & Floating Social Desk */}
            <Route path="/contact" element={<ContactUsPage />} />

            {/* Default Authenticated Landing -> STOCKS */}
            <Route path="*" element={<Navigate to="/watchlist" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function AppRoutes() {
  const { user, loading } = useAuthWallet();
  const [selectedSymbol, setSelectedSymbol] = useState(null);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#070709] text-pink-200 font-extrabold text-sm">
        Initializing TradeArena Terminal...
      </div>
    );
  }

  return (
    <>
      <ToastNotification />
      <Routes>
        {/* Public Welcome & Auth Routes */}
        <Route
          path="/"
          element={user ? <Navigate to="/watchlist" replace /> : <LandingPage />}
        />
        <Route
          path="/auth"
          element={user ? <Navigate to="/watchlist" replace /> : <AuthPage />}
        />

        {/* Protected Trading Platform Routes */}
        <Route
          path="/*"
          element={
            <ProtectedShell
              selectedSymbol={selectedSymbol}
              setSelectedSymbol={setSelectedSymbol}
            />
          }
        />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthWalletProvider>
        <AppRoutes />
      </AuthWalletProvider>
    </BrowserRouter>
  );
}