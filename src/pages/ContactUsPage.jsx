import { useState } from 'react';
import {
  Mail,
  Phone,
  MapPin,
  Send,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
  MessageCircle,
  Sparkles,
  Clock,
  Headphones,
  ExternalLink,
} from 'lucide-react';
import { useAuthWallet } from '../context/AuthWalletContext';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

// Easy-to-edit Contact Config (Update anytime in 1 place)
const DEMO_CONTACT_CONFIG = {
  supportEmail: 'yadavpriyanshu9386@gmail.com',
  businessEmail: 'support@tradearena.in',
  phoneDisplay: '+91 7050862592',
  whatsappNumber: '91 7050862592',
  location: 'UIET Campus, Rohtak & Delhi NCR, India',
  workingHours: 'Mon – Sat • 9:00 AM – 8:00 PM IST',
  socials: {
    whatsapp: 'https://wa.me/917050862592?text=Hi%20TradeArena%20Support!',
    instagram: 'https://instagram.com/tradearena.india',
    facebook: 'https://facebook.com/tradearena.india',
    twitter: 'https://x.com/tradearena_in',
  },
};

// Crisp Inline SVG Icons for WhatsApp, Instagram & Facebook
function WhatsAppIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.758.459 3.473 1.331 4.988L2 22l5.184-1.359a9.927 9.927 0 0 0 4.847 1.258h.004c5.515 0 9.969-4.454 9.969-9.969A9.93 9.93 0 0 0 12.031 2zm5.816 14.274c-.245.691-1.425 1.321-1.976 1.404-.506.076-1.147.108-1.852-.116-.428-.136-.977-.318-1.681-.622-2.956-1.276-4.887-4.253-5.035-4.45-.147-.197-1.202-1.599-1.202-3.051 0-1.452.761-2.165 1.031-2.46.27-.295.59-.369.786-.369.197 0 .393.002.565.01.181.009.424-.069.663.506.245.59.835 2.038.909 2.186.074.147.123.319.025.516-.098.197-.147.319-.295.491-.147.172-.31.384-.442.516-.147.147-.301.307-.129.602.172.295.764 1.26 1.641 2.041 1.128 1.005 2.079 1.317 2.374 1.464.295.147.467.123.639-.074.172-.197.737-.86.934-1.155.197-.295.393-.246.663-.147.27.098 1.72.811 2.015.958.295.147.491.221.565.344.074.123.074.713-.171 1.404z" />
    </svg>
  );
}

function InstagramIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
    </svg>
  );
}

function FacebookIcon({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M22.675 0h-21.35c-.732 0-1.325.593-1.325 1.325v21.351c0 .731.593 1.324 1.325 1.324h11.495v-9.294h-3.128v-3.622h3.128v-2.671c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12v9.293h6.116c.73 0 1.323-.593 1.323-1.325v-21.35c0-.732-.593-1.325-1.325-1.325z" />
    </svg>
  );
}

export default function ContactUsPage() {
  const { user, showToast } = useAuthWallet() || {};

  const [fullName, setFullName] = useState(user?.username || '');
  const [email, setEmail] = useState(
    user?.identifier?.includes('@') ? user.identifier : ''
  );
  const [topic, setTopic] = useState('Trading Terminal & Chart Support');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedTicket, setSubmittedTicket] = useState(null);
  const [copiedField, setCopiedField] = useState('');

  function handleCopy(text, label) {
    navigator.clipboard?.writeText(text);
    setCopiedField(label);
    if (showToast) showToast(`${label} copied to clipboard!`, 'success');
    setTimeout(() => setCopiedField(''), 2000);
  }

  async function handleSubmitTicket(e) {
    e.preventDefault();
    setErrorMsg('');
    if (!fullName.trim() || !email.trim() || !message.trim()) return;

    setSubmitting(true);
    try {
      if (!isSupabaseConfigured || !supabase) {
        throw new Error('Database connection unavailable. Please check .env keys.');
      }

      const ticketId = `TA-${Math.floor(100000 + Math.random() * 900000)}`;

      const { error } = await supabase.from('contact_messages').insert({
        user_id: user?.id || null,
        name: fullName.trim(),
        email: email.trim().toLowerCase(),
        subject: `[${ticketId}] ${topic}`,
        message: message.trim(),
      });

      if (error) throw error;

      setSubmittedTicket({
        id: ticketId,
        name: fullName.trim(),
        email: email.trim(),
        topic,
        message: message.trim(),
        time: new Date().toLocaleString('en-IN'),
      });
      setMessage('');
      if (showToast) {
        showToast(`Ticket ${ticketId} delivered to Priyanshu's Inbox!`, 'success');
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to submit ticket. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative rounded-3xl overflow-hidden p-5 md:p-8 border-2 border-pink-400/40 shadow-[0_25px_70px_rgba(0,0,0,0.95)] page-transition">
      {/* VIBRANT COLORFUL AURORA MESH BACKGROUND */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          background:
            'radial-gradient(circle at 12% 18%, rgba(249, 115, 22, 0.34), transparent 42%), radial-gradient(circle at 88% 15%, rgba(236, 72, 153, 0.36), transparent 45%), radial-gradient(circle at 50% 88%, rgba(139, 92, 246, 0.32), transparent 50%), radial-gradient(circle at 82% 72%, rgba(16, 185, 129, 0.22), transparent 40%), linear-gradient(135deg, #0b0714 0%, #140a1e 48%, #090d16 100%)',
        }}
      />

      {/* FLOATING SOCIAL MEDIA DOCK */}
      <div className="fixed right-4 bottom-6 z-50 flex flex-col gap-3">
        <a
          href={DEMO_CONTACT_CONFIG.socials.whatsapp}
          target="_blank"
          rel="noreferrer"
          title="Chat on WhatsApp"
          className="h-12 w-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-green-600 text-white flex items-center justify-center shadow-[0_10px_25px_rgba(16,185,129,0.55)] hover:scale-110 active:scale-95 transition-all animate-bounce"
          style={{ animationDuration: '2.6s' }}
        >
          <WhatsAppIcon className="w-6 h-6" />
        </a>

        <a
          href={DEMO_CONTACT_CONFIG.socials.instagram}
          target="_blank"
          rel="noreferrer"
          title="Follow on Instagram"
          className="h-12 w-12 rounded-2xl bg-gradient-to-tr from-amber-500 via-pink-500 to-purple-600 text-white flex items-center justify-center shadow-[0_10px_25px_rgba(236,72,153,0.55)] hover:scale-110 active:scale-95 transition-all animate-bounce"
          style={{ animationDuration: '3.1s', animationDelay: '0.3s' }}
        >
          <InstagramIcon className="w-6 h-6" />
        </a>

        <a
          href={DEMO_CONTACT_CONFIG.socials.facebook}
          target="_blank"
          rel="noreferrer"
          title="Connect on Facebook"
          className="h-12 w-12 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center shadow-[0_10px_25px_rgba(59,130,246,0.55)] hover:scale-110 active:scale-95 transition-all animate-bounce"
          style={{ animationDuration: '3.5s', animationDelay: '0.6s' }}
        >
          <FacebookIcon className="w-6 h-6" />
        </a>

        <a
          href={`mailto:${DEMO_CONTACT_CONFIG.supportEmail}`}
          title="Direct Email"
          className="h-12 w-12 rounded-2xl bg-gradient-to-br from-orange-500 to-rose-500 text-white flex items-center justify-center shadow-[0_10px_25px_rgba(249,115,22,0.55)] hover:scale-110 active:scale-95 transition-all"
        >
          <Mail className="w-5 h-5" />
        </a>
      </div>

      {/* MAIN CONTENT LAYER */}
      <div className="relative z-10 space-y-6">
        {/* Colorful Hero Header */}
        <div className="rounded-3xl p-6 md:p-8 bg-[#09090e]/85 backdrop-blur-xl border border-pink-400/40 flex flex-wrap items-center justify-between gap-4 shadow-2xl">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-gradient-to-r from-orange-500/25 via-pink-500/25 to-purple-500/25 border border-pink-400/45 text-[11px] font-extrabold text-pink-100">
              <Headphones className="w-3.5 h-3.5 text-orange-400" />
              24×7 Trader Support & Community Desk
            </div>
            <h2 className="text-3xl md:text-4xl font-extrabold">
              <span className="text-gradient-subtle">Get In Touch With</span>{' '}
              <span className="text-gradient-primary">TradeArena India</span>
            </h2>
            <p className="text-xs md:text-sm text-gray-200 max-w-2xl leading-relaxed">
              Have a question about <span className="highlight-badge">Intraday MIS 5x</span>,{' '}
              <span className="text-pink-300 font-bold">GTT Stop-Loss execution</span>, or want to
              suggest a new feature? Reach out via WhatsApp, Socials, or drop a direct ticket below.
            </p>
          </div>

          <div className="px-4 py-3 rounded-2xl bg-gradient-to-r from-emerald-500/20 to-teal-500/20 border border-emerald-400/45 text-xs font-extrabold text-emerald-200 flex items-center gap-2">
            <Clock className="w-4 h-4 text-emerald-300" />
            {DEMO_CONTACT_CONFIG.workingHours}
          </div>
        </div>

        {/* 3 Colorful Direct Contact Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Email Card */}
          <div className="card-3d rounded-2xl p-5 bg-[#09090e]/90 backdrop-blur-md border-2 border-pink-500/40 space-y-3 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="p-3 rounded-2xl bg-gradient-to-br from-pink-500 to-rose-600 text-white shadow-pink-glow">
                <Mail className="w-5 h-5" />
              </div>
              <button
                type="button"
                onClick={() => handleCopy(DEMO_CONTACT_CONFIG.supportEmail, 'Support Email')}
                className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-pink-500/30 text-[11px] font-extrabold text-pink-200 flex items-center gap-1 transition cursor-pointer"
              >
                {copiedField === 'Support Email' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Copy
                  </>
                )}
              </button>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-pink-300 font-extrabold">
                Official Support Email
              </p>
              <p className="text-sm font-extrabold text-white mt-0.5 break-all">
                {DEMO_CONTACT_CONFIG.supportEmail}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">{DEMO_CONTACT_CONFIG.businessEmail}</p>
            </div>
          </div>

          {/* Phone & WhatsApp Card */}
          <div className="card-3d rounded-2xl p-5 bg-[#09090e]/90 backdrop-blur-md border-2 border-emerald-500/40 space-y-3 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="p-3 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg">
                <Phone className="w-5 h-5" />
              </div>
              <button
                type="button"
                onClick={() => handleCopy(DEMO_CONTACT_CONFIG.phoneDisplay, 'Helpline Number')}
                className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-emerald-500/30 text-[11px] font-extrabold text-emerald-200 flex items-center gap-1 transition cursor-pointer"
              >
                {copiedField === 'Helpline Number' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Copy
                  </>
                )}
              </button>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-emerald-300 font-extrabold">
                Phone & WhatsApp Desk
              </p>
              <p className="text-base font-extrabold text-white mt-0.5">
                {DEMO_CONTACT_CONFIG.phoneDisplay}
              </p>
              <p className="text-xs text-emerald-300/80 mt-0.5">Instant WhatsApp Reply Active</p>
            </div>
          </div>

          {/* Office / Campus Location Card */}
          <div className="card-3d rounded-2xl p-5 bg-[#09090e]/90 backdrop-blur-md border-2 border-orange-500/40 space-y-3 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="p-3 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-orange-glow">
                <MapPin className="w-5 h-5" />
              </div>
              <span className="px-2.5 py-1 rounded-full bg-orange-500/20 text-orange-200 text-[10px] font-extrabold border border-orange-400/35">
                INDIA HQ
              </span>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-orange-300 font-extrabold">
                Engineering Studio
              </p>
              <p className="text-sm font-extrabold text-white mt-0.5">
                {DEMO_CONTACT_CONFIG.location}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">Built by Priyanshu Kumar</p>
            </div>
          </div>
        </div>

        {/* Main Grid: Interactive Support Ticket Form (7 Cols) + Social Media Hub (5 Cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT 7 COLS: Support Message Form */}
          <div className="lg:col-span-7 rounded-3xl p-6 md:p-7 bg-[#09090e]/92 backdrop-blur-xl border-2 border-pink-400/40 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg md:text-xl font-extrabold text-gradient-subtle flex items-center gap-2">
                <MessageCircle className="w-5 h-5 text-orange-400" />
                Send a Direct Message
              </h3>
              <span className="text-[11px] text-pink-300 font-bold">Avg. Reply Under 2 Hours</span>
            </div>

            {errorMsg && (
              <div className="p-3.5 rounded-2xl bg-red-500/15 border border-red-400/50 text-xs text-red-200 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span className="font-semibold">{errorMsg}</span>
              </div>
            )}

            {submittedTicket && (
              <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-400/50 space-y-2 page-transition">
                <div className="flex items-center gap-2 text-emerald-300 font-extrabold text-sm">
                  <CheckCircle2 className="w-5 h-5" />
                  Ticket #{submittedTicket.id} Saved to Priyanshu's Inbox!
                </div>
                <p className="text-xs text-gray-200">
                  Thank you <strong>{submittedTicket.name}</strong>! Your message has been securely
                  delivered. We will reply to{' '}
                  <span className="text-emerald-300 font-bold">{submittedTicket.email}</span>{' '}
                  regarding <strong>{submittedTicket.topic}</strong>.
                </p>
                <a
                  href={`mailto:${DEMO_CONTACT_CONFIG.supportEmail}?subject=${encodeURIComponent(
                    `[${submittedTicket.id}] ${submittedTicket.topic}`
                  )}&body=${encodeURIComponent(
                    `From: ${submittedTicket.name} (${submittedTicket.email})\n\n${submittedTicket.message}`
                  )}`}
                  className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-orange-300 hover:text-orange-200 pt-1"
                >
                  Also send via Gmail App <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}

            <form onSubmit={handleSubmitTicket} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-pink-200 mb-1.5">
                    Your Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Priyanshu Kumar"
                    className="w-full px-4 py-3 rounded-xl bg-[#050508] border border-pink-500/40 text-sm text-white font-semibold focus:outline-none focus:border-orange-400"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-pink-200 mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-4 py-3 rounded-xl bg-[#050508] border border-pink-500/40 text-sm text-white font-semibold focus:outline-none focus:border-orange-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-pink-200 mb-1.5">
                  Inquiry Category
                </label>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-[#050508] border border-pink-500/40 text-sm text-white font-bold focus:outline-none focus:border-orange-400"
                >
                  <option className="bg-[#09090e]">Trading Terminal & Chart Support</option>
                  <option className="bg-[#09090e]">Wallet & Virtual Coins Issue</option>
                  <option className="bg-[#09090e]">New NSE / BSE Stock Request</option>
                  <option className="bg-[#09090e]">Feature Suggestion & Feedback</option>
                  <option className="bg-[#09090e]">Partnership & Campus Tournament</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-pink-200 mb-1.5">
                  Your Message *
                </label>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe your query, bug report, or feature idea in detail..."
                  className="w-full px-4 py-3 rounded-xl bg-[#050508] border border-pink-500/40 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-orange-400"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-orange-500 via-pink-500 to-purple-600 hover:brightness-110 text-white font-extrabold text-sm uppercase tracking-wider shadow-orange-glow flex items-center justify-center gap-2 transition hover:scale-[1.01] cursor-pointer disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                {submitting ? 'Delivering Message...' : 'Submit Support Message'}
              </button>
            </form>
          </div>

          {/* RIGHT 5 COLS: Colorful Social Media Connect Cards */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-3xl p-6 bg-[#09090e]/92 backdrop-blur-xl border-2 border-purple-400/40 space-y-4 shadow-2xl">
              <div className="flex items-center gap-2 text-sm font-extrabold text-gradient-subtle">
                <Sparkles className="w-4 h-4 text-orange-400" />
                Connect With Our Social Handles
              </div>
              <p className="text-xs text-gray-300 leading-relaxed">
                Join our daily Indian stock market watchlist updates, chart breakdowns, and live
                leaderboard announcements across social platforms:
              </p>

              {/* WhatsApp Community Banner */}
              <a
                href={DEMO_CONTACT_CONFIG.socials.whatsapp}
                target="_blank"
                rel="noreferrer"
                className="card-3d block p-4 rounded-2xl bg-gradient-to-r from-emerald-600/30 to-green-500/20 border border-emerald-400/50 hover:border-emerald-300 transition"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-emerald-500 text-white shadow-lg">
                      <WhatsAppIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-extrabold text-white">WhatsApp Live Support</p>
                      <p className="text-[11px] text-emerald-200">@TradeArena_India • Fast Chat</p>
                    </div>
                  </div>
                  <ExternalLink className="w-4 h-4 text-emerald-300" />
                </div>
              </a>

              {/* Instagram Banner */}
              <a
                href={DEMO_CONTACT_CONFIG.socials.instagram}
                target="_blank"
                rel="noreferrer"
                className="card-3d block p-4 rounded-2xl bg-gradient-to-r from-pink-600/30 via-rose-500/25 to-amber-500/20 border border-pink-400/50 hover:border-pink-300 transition"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-gradient-to-tr from-amber-500 via-pink-500 to-purple-600 text-white shadow-lg">
                      <InstagramIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-extrabold text-white">Instagram Reels & Charts</p>
                      <p className="text-[11px] text-pink-200">@tradearena.india</p>
                    </div>
                  </div>
                  <ExternalLink className="w-4 h-4 text-pink-300" />
                </div>
              </a>

              {/* Facebook Banner */}
              <a
                href={DEMO_CONTACT_CONFIG.socials.facebook}
                target="_blank"
                rel="noreferrer"
                className="card-3d block p-4 rounded-2xl bg-gradient-to-r from-blue-600/30 to-indigo-500/20 border border-blue-400/50 hover:border-blue-300 transition"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-blue-600 text-white shadow-lg">
                      <FacebookIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-extrabold text-white">Facebook Traders Club</p>
                      <p className="text-[11px] text-blue-200">fb.com/tradearena.india</p>
                    </div>
                  </div>
                  <ExternalLink className="w-4 h-4 text-blue-300" />
                </div>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}