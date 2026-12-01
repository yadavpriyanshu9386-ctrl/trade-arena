import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  TrendingUp,
  Mail,
  KeyRound,
  User,
  ShieldCheck,
  Sparkles,
  AlertTriangle,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import { useAuthWallet } from '../context/AuthWalletContext';
import { isSupabaseConfigured } from '../lib/supabaseClient';

export default function AuthPage() {
  const { sendLoginOtp, verifyLoginOtp, loginWithGoogle } = useAuthWallet();
  const navigate = useNavigate();

  const [step, setStep] = useState('INPUT'); // 'INPUT' | 'OTP'
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  async function handleSendOtp(e) {
    e.preventDefault();
    setErrorMsg('');

    if (!isSupabaseConfigured) {
      setErrorMsg('Supabase .env keys missing! Check VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY.');
      return;
    }

    setLoading(true);
    try {
      await sendLoginOtp({ email, username });
      setStep('OTP');
    } catch (err) {
      setErrorMsg(err?.message || 'Could not send OTP. Please check email address.');
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e) {
    e.preventDefault();
    setErrorMsg('');

    if (otp.trim().length < 6) {
      setErrorMsg('Please enter the 6-digit OTP sent to your email.');
      return;
    }

    setLoading(true);
    try {
      await verifyLoginOtp({ email, token: otp });
      navigate('/watchlist', { replace: true });
    } catch (err) {
      setErrorMsg(err?.message || 'Invalid or expired OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setErrorMsg('');
    try {
      await loginWithGoogle();
    } catch (err) {
      setErrorMsg(err?.message || 'Google sign-in failed.');
    }
  }

  return (
    <div className="min-h-screen bg-[#070709] text-white flex items-center justify-center p-4">
      <div
        style={{ backgroundColor: '#09090e' }}
        className="w-full max-w-md rounded-3xl p-7 md:p-8 bg-[#09090e] border-2 border-pink-500/40 shadow-[0_25px_70px_rgba(0,0,0,0.95)] space-y-6"
      >
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-pink-500/15 border border-pink-400/35 text-[11px] font-extrabold text-pink-200">
            <TrendingUp className="w-3.5 h-3.5 text-orange-400" />
            TradeArena India • Passwordless OTP Access
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-gradient-subtle">
            {step === 'INPUT' ? 'Login or Create Account' : 'Verify 6-Digit OTP'}
          </h1>
          <p className="text-xs text-gray-300 leading-relaxed">
            {step === 'INPUT'
              ? 'New & existing traders log in from one place — no password to remember. New accounts auto-claim ₹1,00,000.'
              : `Enter the 6-digit verification code sent to ${email}`}
          </p>
        </div>

        {/* Error Box */}
        {errorMsg && (
          <div className="p-3.5 rounded-2xl bg-red-500/15 border border-red-400/50 text-xs text-red-200 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span className="font-semibold">{errorMsg}</span>
          </div>
        )}

        {step === 'INPUT' ? (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <div>
              <label className="block text-[11px] font-extrabold uppercase text-pink-200 mb-1">
                Trader Display Name (For New Accounts)
              </label>
              <div className="flex items-center rounded-xl bg-[#050508] border border-pink-500/35 focus-within:border-orange-400 px-3.5 py-2.5">
                <User className="w-4 h-4 text-orange-400 mr-2.5" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. Priyanshu Yadav"
                  className="w-full bg-transparent text-sm text-white font-semibold focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-extrabold uppercase text-pink-200 mb-1">
                Email Address *
              </label>
              <div className="flex items-center rounded-xl bg-[#050508] border border-pink-500/35 focus-within:border-orange-400 px-3.5 py-2.5">
                <Mail className="w-4 h-4 text-orange-400 mr-2.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@gmail.com"
                  className="w-full bg-transparent text-sm text-white font-semibold focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-orange-500 via-pink-500 to-purple-600 hover:brightness-110 text-white font-extrabold text-xs uppercase tracking-wider shadow-orange-glow flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              {loading ? 'Sending OTP...' : 'Send Login OTP'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div>
              <label className="block text-[11px] font-extrabold uppercase text-pink-200 mb-1">
                6-Digit Email OTP *
              </label>
              <div className="flex items-center rounded-xl bg-[#050508] border border-orange-400/60 px-3.5 py-3">
                <KeyRound className="w-4 h-4 text-orange-400 mr-2.5" />
               <input
  type="text"
  inputMode="numeric"
  maxLength={6}
  required
  value={otp}
  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
  placeholder="Enter 6-digit code"
  className="w-full bg-transparent text-lg tracking-[0.35em] text-white font-extrabold focus:outline-none"
/>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-110 text-black font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
            >
              {loading ? 'Verifying...' : 'Verify OTP & Enter Arena'}
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="flex items-center justify-between text-xs pt-1">
              <button
                type="button"
                onClick={() => {
                  setStep('INPUT');
                  setOtp('');
                  setErrorMsg('');
                }}
                className="text-gray-400 hover:text-white font-bold cursor-pointer"
              >
                ← Change Email
              </button>

              <button
                type="button"
                onClick={handleSendOtp}
                disabled={loading}
                className="text-orange-400 hover:text-orange-300 font-extrabold flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Resend OTP
              </button>
            </div>
          </form>
        )}

        {/* Divider */}
        <div className="relative flex items-center justify-center">
          <div className="border-t border-pink-500/20 w-full" />
          <span className="bg-[#09090e] px-3 text-[10px] font-bold text-gray-500 uppercase">
            OR
          </span>
          <div className="border-t border-pink-500/20 w-full" />
        </div>

        {/* Google One-Click Auth */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          className="w-full py-3 rounded-xl bg-[#14141e] hover:bg-white/10 border border-pink-500/35 text-xs font-extrabold text-white transition cursor-pointer"
        >
          Continue with Google (1-Click)
        </button>

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-emerald-300 font-bold">
          <ShieldCheck className="w-4 h-4" />
          Strict ₹1,00,000 One-Time Grant • Cloud Synced
        </div>
      </div>
    </div>
  );
}