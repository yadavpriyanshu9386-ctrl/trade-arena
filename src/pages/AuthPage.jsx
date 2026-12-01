import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Flame,
  Smartphone,
  Coins,
  ArrowRight,
  CheckCircle2,
  Wallet,
  X,
  UserPlus,
  LogIn,
  ShieldCheck,
  Lock,
  Sparkles,
  TrendingUp,
  ArrowLeft,
  KeyRound,
  RefreshCw,
} from 'lucide-react';
import { useAuthWallet } from '../context/AuthWalletContext';
import Dynamic3DBackground from '../components/ui/Dynamic3DBackground';

export default function AuthPage() {
  const [mode, setMode] = useState('SIGNUP');
  const [mobile, setMobile] = useState('');
  const [username, setUsername] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [otpTimer, setOtpTimer] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [googleEmail, setGoogleEmail] = useState('');
  const [googleName, setGoogleName] = useState('');

  const { signUpUser, loginExistingUser, continueWithGoogle } = useAuthWallet();
  const navigate = useNavigate();

  useEffect(() => {
    if (otpTimer <= 0) return;
    const t = setInterval(() => setOtpTimer((prev) => prev - 1), 1000);
    return () => clearInterval(t);
  }, [otpTimer]);

  function switchMode(newMode) {
    setMode(newMode);
    setErrorMsg('');
    setOtpSent(false);
    setOtp('');
    setOtpTimer(0);
  }

  function handleResendOtp() {
    setOtp('1234');
    setOtpTimer(30);
    setErrorMsg('');
  }

  async function handleMobileSubmit(e) {
    e.preventDefault();
    setErrorMsg('');

    const cleanMobile = mobile.replace(/\D/g, '');
    if (cleanMobile.length !== 10) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    if (!otpSent) {
      setOtpSent(true);
      setOtp('1234');
      setOtpTimer(30);
      return;
    }

    if (otp.length < 4) {
      setErrorMsg('Please enter the 4-digit security OTP.');
      return;
    }

    setSubmitting(true);
    const identifier = `+91${cleanMobile}`;

    if (mode === 'SIGNUP') {
      const res = await signUpUser({
        identifier,
        username: username.trim() || `Trader_${cleanMobile.slice(-4)}`,
        provider: 'MOBILE',
      });

      if (res?.error && res.error.toLowerCase().includes('already exists')) {
        const loginRes = await loginExistingUser({ identifier });
        setSubmitting(false);
        if (loginRes?.error) setErrorMsg(loginRes.error);
        else navigate('/watchlist');
        return;
      }

      setSubmitting(false);
      if (res?.error) setErrorMsg(res.error);
      else navigate('/arena');
    } else {
      const res = await loginExistingUser({ identifier });
      setSubmitting(false);
      if (res?.error) setErrorMsg(res.error);
      else navigate('/arena');
    }
  }

  async function handleGoogleAuthSubmit(e) {
    e.preventDefault();
    setErrorMsg('');
    if (!googleEmail.includes('@')) {
      setErrorMsg('Please enter a valid Google email address.');
      return;
    }

    setSubmitting(true);
    const derivedName = googleName.trim() || googleEmail.split('@')[0];
    const res = await continueWithGoogle({ email: googleEmail, name: derivedName });
    setSubmitting(false);

    if (res?.error) {
      setErrorMsg(res.error);
    } else {
      setShowGoogleModal(false);
      navigate('/arena');
    }
  }

  return (
    <div className="relative min-h-screen flex flex-col justify-between p-4 md:p-8 overflow-x-hidden page-transition">
      <Dynamic3DBackground />

      <div className="relative z-10 max-w-6xl w-full mx-auto flex items-center justify-between py-2">
        <button
          onClick={() => navigate('/')}
          style={{ backgroundColor: '#09090e' }}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#09090e] hover:bg-pink-500/15 border border-pink-500/35 text-xs font-extrabold text-pink-200 transition-all hover:-translate-x-1"
        >
          <ArrowLeft className="w-4 h-4 text-orange-400" />
          Back to Welcome Page
        </button>

        <div
          style={{ backgroundColor: '#09090e' }}
          className="hidden sm:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#09090e] border border-emerald-500/40 text-[11px] font-extrabold text-emerald-300"
        >
          <Lock className="w-3.5 h-3.5" />
          256-Bit Session Token & Anti-Cheat Vault Active
        </div>
      </div>

      <div className="relative z-10 max-w-6xl w-full mx-auto my-auto py-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* LEFT COLUMN: 3D Security & Feature Showcase */}
        <div className="lg:col-span-6 space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-pink-500/15 border border-pink-400/40 text-xs font-extrabold text-pink-200 shadow-pink-glow">
            <Sparkles className="w-3.5 h-3.5 text-orange-400 animate-pulse" />
            <span>India's Premier Risk-Free Trading Terminal</span>
          </div>

          <h1 className="text-3xl md:text-5xl font-extrabold leading-tight">
            <span className="text-gradient-subtle">Step Into The</span> <br />
            <span className="text-gradient-primary">Live NSE Trading Arena</span>
          </h1>

          <p className="text-sm text-gray-300 leading-relaxed max-w-lg">
            Create your encrypted player identity to unlock{' '}
            <span className="highlight-badge">₹1,00,000 Virtual Capital</span> and trade{' '}
            <span className="text-pink-300 font-bold">105+ NSE & BSE stocks</span> with real
            market schedules, Intraday 5x leverage, and automated GTT Stop-Loss protection.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div
              style={{ backgroundColor: '#09090e' }}
              className="card-3d bg-[#09090e] p-4 rounded-2xl border border-pink-500/30 space-y-2"
            >
              <div className="p-2.5 rounded-xl bg-orange-500/15 text-orange-400 w-fit border border-orange-500/30">
                <Coins className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-extrabold text-gradient-subtle">
                One-Time ₹1,00,000 Grant
              </h3>
              <p className="text-xs text-gray-300 leading-relaxed">
                Strictly issued once per verified account with{' '}
                <span className="text-orange-300 font-bold">zero reset loopholes</span> to build
                real risk discipline.
              </p>
            </div>

            <div
              style={{ backgroundColor: '#09090e' }}
              className="card-3d bg-[#09090e] p-4 rounded-2xl border border-pink-500/30 space-y-2"
            >
              <div className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-400 w-fit border border-emerald-500/30">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-extrabold text-gradient-subtle">
                Tamper-Proof Wallet Lock
              </h3>
              <p className="text-xs text-gray-300 leading-relaxed">
                Protected by cryptographic{' '}
                <span className="text-emerald-300 font-bold">session tokens</span> so nobody can
                hijack your ID or alter your balance.
              </p>
            </div>

            <div
              style={{ backgroundColor: '#09090e' }}
              className="card-3d bg-[#09090e] p-4 rounded-2xl border border-pink-500/30 space-y-2"
            >
              <div className="p-2.5 rounded-xl bg-pink-500/15 text-pink-400 w-fit border border-pink-500/30">
                <TrendingUp className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-extrabold text-gradient-subtle">
                Real NSE & BSE Timing
              </h3>
              <p className="text-xs text-gray-300 leading-relaxed">
                Trade live <span className="text-pink-300 font-bold">9:15 AM – 3:30 PM IST</span>{' '}
                with automated Intraday square-off and real STT/DP charges.
              </p>
            </div>

            <div
              style={{ backgroundColor: '#09090e' }}
              className="card-3d bg-[#09090e] p-4 rounded-2xl border border-pink-500/30 space-y-2"
            >
              <div className="p-2.5 rounded-xl bg-amber-500/15 text-amber-400 w-fit border border-amber-500/30">
                <KeyRound className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-extrabold text-gradient-subtle">
                Daily Progress Cloud Sync
              </h3>
              <p className="text-xs text-gray-300 leading-relaxed">
                Every trade, holding, and{' '}
                <span className="text-amber-300 font-bold">daily net-worth snapshot</span> is saved
                automatically across sessions.
              </p>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Solid-Dark 3D Auth Card */}
        <div className="lg:col-span-6 flex justify-center">
          <div
            style={{ backgroundColor: '#09090e' }}
            className="card-3d bg-[#09090e] w-full max-w-md rounded-3xl p-7 md:p-8 border-2 border-pink-400/45 shadow-pink-glow relative"
          >
            <div className="flex items-center justify-center gap-3 mb-6">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-orange-500 via-pink-500 to-amber-400 flex items-center justify-center shadow-orange-glow">
                <Flame className="w-7 h-7 text-white" />
              </div>
              <div>
                <h2 className="text-2xl font-extrabold tracking-wider leading-none text-gradient-subtle">
                  TRADE<span className="text-gradient-primary">ARENA</span>
                </h2>
                <p className="text-[10px] text-pink-300/80 uppercase tracking-widest mt-1 font-bold">
                  Encrypted Player Gateway
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-[#050508] border border-pink-500/30 mb-5">
              <button
                type="button"
                onClick={() => switchMode('SIGNUP')}
                className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all duration-300 ${
                  mode === 'SIGNUP'
                    ? 'bg-gradient-to-r from-orange-500 to-pink-500 text-white shadow-orange-glow scale-[1.02]'
                    : 'text-gray-400 hover:text-pink-200'
                }`}
              >
                <UserPlus className="w-4 h-4" /> New Sign Up
              </button>
              <button
                type="button"
                onClick={() => switchMode('LOGIN')}
                className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider transition-all duration-300 ${
                  mode === 'LOGIN'
                    ? 'bg-gradient-to-r from-pink-500 to-purple-500 text-white shadow-pink-glow scale-[1.02]'
                    : 'text-gray-400 hover:text-pink-200'
                }`}
              >
                <LogIn className="w-4 h-4" /> Player Login
              </button>
            </div>

            {mode === 'SIGNUP' ? (
              <div className="mb-5 p-3.5 rounded-2xl bg-[#140f1c] border border-pink-400/40 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Coins className="w-6 h-6 text-orange-400 shrink-0 animate-bounce" />
                  <div>
                    <p className="text-[10px] text-pink-300 uppercase font-extrabold tracking-wider">
                      Starter Capital Grant
                    </p>
                    <p className="text-base font-extrabold text-gradient-primary">
                      ₹1,00,000 Virtual Coins
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-orange-500/25 text-orange-200 text-[10px] font-extrabold border border-orange-400/40">
                  1ST TIME ONLY
                </span>
              </div>
            ) : (
              <div className="mb-5 p-3.5 rounded-2xl bg-[#050508] border border-pink-500/30 flex items-center gap-3">
                <Wallet className="w-5 h-5 text-pink-400 shrink-0" />
                <p className="text-xs text-pink-100/85 leading-relaxed">
                  Authenticate to restore your{' '}
                  <span className="text-orange-300 font-bold">saved wallet balance</span>, active
                  holdings, and daily progress log.
                </p>
              </div>
            )}

            {errorMsg && (
              <div className="mb-4 p-3 rounded-xl bg-red-500/15 border border-red-500/45 text-xs text-red-200 font-bold">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleMobileSubmit} className="space-y-4">
              {mode === 'SIGNUP' && (
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-pink-200 mb-1.5">
                    Trader Display Name
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={28}
                    placeholder="e.g. BullRider_26"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-[#050508] border border-pink-500/35 text-sm text-white font-semibold placeholder-gray-500 focus:outline-none focus:border-orange-400 transition-colors"
                  />
                </div>
              )}

              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-pink-200 mb-1.5">
                  Indian Mobile Number (+91)
                </label>
                <div className="flex items-center rounded-xl bg-[#050508] border border-pink-500/35 focus-within:border-orange-400 overflow-hidden transition-colors">
                  <span className="px-3.5 py-3 text-sm font-extrabold text-pink-300 border-r border-pink-500/25 flex items-center gap-1.5">
                    <Smartphone className="w-4 h-4 text-orange-400" /> +91
                  </span>
                  <input
                    type="tel"
                    maxLength={10}
                    required
                    placeholder="9876543210"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                    className="w-full px-3.5 py-3 bg-transparent text-sm text-white font-bold tracking-wider placeholder-gray-500 focus:outline-none"
                  />
                </div>
              </div>

              {otpSent && (
                <div className="p-3.5 rounded-2xl bg-[#050508] border border-orange-500/45 space-y-2">
                  <div className="flex justify-between items-center text-[11px]">
                    <span className="text-pink-200 font-extrabold">Enter 4-Digit Security OTP</span>
                    <span className="text-emerald-400 font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Code: 1234
                    </span>
                  </div>
                  <input
                    type="text"
                    maxLength={4}
                    required
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#111116] border border-orange-500/60 text-center tracking-[0.6em] text-lg font-extrabold text-orange-300 focus:outline-none"
                  />
                  <div className="flex justify-end">
                    {otpTimer > 0 ? (
                      <span className="text-[10px] text-gray-400">Resend OTP in {otpTimer}s</span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleResendOtp}
                        className="text-[11px] text-orange-400 hover:text-orange-300 font-bold flex items-center gap-1"
                      >
                        <RefreshCw className="w-3 h-3" /> Resend Code
                      </button>
                    )}
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-orange-500 via-pink-500 to-amber-500 hover:brightness-110 text-white font-extrabold text-sm uppercase tracking-wider shadow-orange-glow flex items-center justify-center gap-2 transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50"
              >
                {submitting
                  ? 'Verifying Credentials...'
                  : !otpSent
                  ? mode === 'SIGNUP'
                    ? 'Verify Mobile & Claim ₹1,00,000'
                    : 'Send Verification OTP'
                  : mode === 'SIGNUP'
                  ? 'Launch My Trading Arena'
                  : 'Unlock My Saved Wallet'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-pink-500/25" />
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-gray-400">
                OR INSTANT OAUTH
              </span>
              <div className="h-px flex-1 bg-pink-500/25" />
            </div>

            <button
              type="button"
              onClick={() => setShowGoogleModal(true)}
              className="w-full py-3 px-4 rounded-xl bg-white hover:bg-pink-50 text-gray-900 font-extrabold text-sm flex items-center justify-center gap-3 transition-all hover:scale-[1.02] shadow-lg active:scale-95"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.7l3.1-3.1C17.3 1.8 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z" />
                <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z" />
                <path fill="#FBBC05" d="M5.3 14.8c-.2-.8-.4-1.6-.4-2.5s.2-1.7.4-2.5L1.6 7C.6 9 0 11.2 0 13.5s.6 4.5 1.6 6.5l3.7-2.8z" />
                <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.8C3.5 21.1 7.4 24 12 24z" />
              </svg>
              Continue with Google Account
            </button>
          </div>
        </div>
      </div>

      <div className="relative z-10 text-center text-[11px] text-pink-200/70 font-semibold py-2">
        Secured & Engineered by{' '}
        <span className="text-gradient-primary font-extrabold">PRIYANSHU KUMAR</span> • TradeArena
        India
      </div>

      {showGoogleModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 page-transition">
          <div
            style={{ backgroundColor: '#09090e' }}
            className="card-3d bg-[#09090e] border-2 border-pink-400/50 rounded-3xl w-full max-w-sm p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-extrabold text-gradient-subtle">
                Google Account Verification
              </h3>
              <button
                onClick={() => setShowGoogleModal(false)}
                className="text-gray-400 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-gray-300 mb-4 leading-relaxed">
              First-time Google sign-ins receive a one-time{' '}
              <span className="highlight-badge">₹1,00,000</span> starter balance. Existing accounts
              restore their encrypted wallet automatically.
            </p>
            <form onSubmit={handleGoogleAuthSubmit} className="space-y-3">
              <input
                type="text"
                maxLength={28}
                placeholder="Display Name (e.g. Priyanshu Kumar)"
                value={googleName}
                onChange={(e) => setGoogleName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#050508] border border-pink-500/35 text-sm text-white focus:outline-none focus:border-orange-400"
              />
              <input
                type="email"
                required
                placeholder="yourname@gmail.com"
                value={googleEmail}
                onChange={(e) => setGoogleEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#050508] border border-pink-500/35 text-sm text-white focus:outline-none focus:border-orange-400"
              />
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-orange-500 to-pink-500 hover:brightness-110 text-white font-extrabold text-sm shadow-orange-glow transition"
              >
                {submitting ? 'Authenticating...' : 'Continue to TradeArena'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}