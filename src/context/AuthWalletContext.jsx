import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

const AuthWalletContext = createContext(null);

export function AuthWalletProvider({ children }) {
  const [user, setUser] = useState(null);
  const [holdings, setHoldings] = useState([]);
  const [orders, setOrders] = useState([]);
  const [dailyProgress, setDailyProgress] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4200);
  }, []);

  // Sync profile, active holdings, verified orders & leaderboard from Supabase
  const syncUserPortfolio = useCallback(async (authUser) => {
    if (!authUser || !supabase) {
      setUser(null);
      setHoldings([]);
      setOrders([]);
      setDailyProgress([]);
      return;
    }

    try {
      // 1. Fetch or auto-create ₹1,00,000 profile
      let { data: profile, error: profileErr } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .maybeSingle();

      if (!profile && !profileErr) {
        const fallbackName =
          authUser.user_metadata?.username ||
          authUser.user_metadata?.full_name ||
          authUser.email?.split('@')[0] ||
          'Trader';

        const { data: created } = await supabase
          .from('profiles')
          .insert({
            id: authUser.id,
            username: fallbackName,
            identifier: authUser.email || authUser.phone || authUser.id,
            virtual_balance: 100000.0,
          })
          .select()
          .single();

        profile = created;
      }

      if (profile) {
        setUser(profile);
      }

      // 2. Fetch holdings, order ledger, daily progress & leaderboard
      const [holdingsRes, ordersRes, progressRes, leadersRes] = await Promise.all([
        supabase
          .from('holdings')
          .select('*')
          .eq('user_id', authUser.id)
          .order('updated_at', { ascending: false }),
        supabase
          .from('orders')
          .select('*')
          .eq('user_id', authUser.id)
          .order('created_at', { ascending: false })
          .limit(200),
        supabase
          .from('daily_progress')
          .select('*')
          .eq('user_id', authUser.id)
          .order('date', { ascending: true })
          .limit(30),
        supabase
          .from('profiles')
          .select('id, username, virtual_balance')
          .order('virtual_balance', { ascending: false })
          .limit(25),
      ]);

      setHoldings(holdingsRes.data || []);
      setOrders(ordersRes.data || []);
      setDailyProgress(progressRes.data || []);
      setLeaderboard(leadersRes.data || []);
    } catch (err) {
      console.error('Supabase portfolio sync error:', err.message);
    }
  }, []);

  // Listen to Supabase Auth session changes
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!mounted) return;
      if (session?.user) {
        await syncUserPortfolio(session.user);
      }
      if (mounted) setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        await syncUserPortfolio(session.user);
      } else {
        setUser(null);
        setHoldings([]);
        setOrders([]);
        setDailyProgress([]);
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [syncUserPortfolio]);

  // 1. UNIFIED OTP SEND
  async function sendLoginOtp({ email, username }) {
    if (!supabase) throw new Error('Supabase keys missing in .env');
    const cleanEmail = email.trim().toLowerCase();

    const { error } = await supabase.auth.signInWithOtp({
      email: cleanEmail,
      options: {
        shouldCreateUser: true,
        data: {
          username: username?.trim() || cleanEmail.split('@')[0],
        },
      },
    });

    if (error) throw error;
    showToast(`6-digit OTP sent to ${cleanEmail}! Check Inbox or Spam.`, 'success');
    return true;
  }

  // 2. VERIFY 6-DIGIT OTP & UNLOCK WALLET
  async function verifyLoginOtp({ email, token }) {
    if (!supabase) throw new Error('Supabase keys missing in .env');
    const cleanEmail = email.trim().toLowerCase();

    const { data, error } = await supabase.auth.verifyOtp({
      email: cleanEmail,
      token: token.trim(),
      type: 'email',
    });

    if (error) throw error;

    if (data?.user) {
      await syncUserPortfolio(data.user);
      showToast('Verified! Live NSE/BSE Trading Terminal Unlocked.', 'success');
    }
    return data;
  }

  // 3. OPTIONAL EMAIL + PASSWORD SIGNUP
  async function registerUser({ username, identifier, password }) {
    if (!supabase) throw new Error('Supabase keys missing in .env');
    const cleanEmail = identifier.trim().toLowerCase();

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: { username: username?.trim() || cleanEmail.split('@')[0] },
      },
    });

    if (error) throw error;
    if (data?.user) {
      await syncUserPortfolio(data.user);
      showToast('Account created! ₹1,00,000 virtual capital granted.', 'success');
    }
    return data;
  }

  // 4. OPTIONAL EMAIL + PASSWORD LOGIN
  async function loginUser({ identifier, password }) {
    if (!supabase) throw new Error('Supabase keys missing in .env');
    const cleanEmail = identifier.trim().toLowerCase();

    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (error) throw error;
    if (data?.user) {
      await syncUserPortfolio(data.user);
      showToast('Authenticated! Welcome back to TradeArena.', 'success');
    }
    return data;
  }

  // 5. GOOGLE ONE-CLICK OAUTH
  async function loginWithGoogle() {
    if (!supabase) throw new Error('Supabase keys missing in .env');
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/watchlist`,
      },
    });
    if (error) throw error;
  }

  // 6. SECURE LOGOUT
  async function logoutUser() {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setHoldings([]);
    setOrders([]);
    setDailyProgress([]);
    showToast('Session locked securely.', 'info');
  }

  // 7. ATOMIC SERVER-SIDE BUY / SELL / GTT SQUARE-OFF EXECUTION
  async function placeOrder({
    symbol,
    exchange = 'NSE',
    side,
    productType = 'CNC',
    quantity,
    price,
    stopLoss = null,
    targetPrice = null,
    triggerReason = 'EXECUTED',
  }) {
    if (!supabase || !user) {
      showToast('Please log in to execute orders.', 'error');
      return { success: false, error: 'Not logged in' };
    }

    try {
      const { data, error } = await supabase.rpc('execute_trade_order', {
        p_symbol: symbol,
        p_exchange: exchange,
        p_side: side,
        p_product_type: productType,
        p_quantity: Number(quantity),
        p_price: Number(price),
        p_stop_loss: stopLoss ? Number(stopLoss) : null,
        p_target_price: targetPrice ? Number(targetPrice) : null,
        p_trigger_reason: triggerReason,
      });

      if (error) throw error;

      const {
        data: { user: authUser },
      } = await supabase.auth.getUser();
      if (authUser) {
        await syncUserPortfolio(authUser);
      }

      const pnlMsg =
        side !== 'BUY' && typeof data?.realized_pnl === 'number'
          ? ` | Net P&L: ${data.realized_pnl >= 0 ? '+' : ''}₹${data.realized_pnl.toFixed(2)}`
          : '';

      showToast(
        `${side} ${quantity} ${symbol} (${productType}) @ ₹${Number(price).toFixed(2)}${pnlMsg}`,
        'success'
      );
      return { success: true, data };
    } catch (err) {
      console.error('Order execution error:', err);
      showToast(err.message || 'Order rejected by risk engine.', 'error');
      return { success: false, error: err.message };
    }
  }

  // Wrapper for OrderPanel.jsx executeBuy
  async function executeBuy({
    symbol,
    price,
    quantity,
    productType = 'CNC',
    stopLoss = null,
    targetPrice = null,
  }) {
    return placeOrder({
      symbol,
      side: 'BUY',
      productType,
      quantity,
      price,
      stopLoss,
      targetPrice,
      triggerReason: 'EXECUTED',
    });
  }

  // Wrapper for OrderPanel.jsx executeSell
  async function executeSell({
    symbol,
    price,
    quantity,
    productType = 'CNC',
    triggerReason = 'MANUAL',
  }) {
    return placeOrder({
      symbol,
      side: 'SELL',
      productType,
      quantity,
      price,
      triggerReason,
    });
  }

  return (
    <AuthWalletContext.Provider
      value={{
        user,
        holdings,
        orders,
        dailyProgress,
        leaderboard,
        loading,
        toast,
        showToast,
        sendLoginOtp,
        verifyLoginOtp,
        registerUser,
        signUpUser: registerUser,
        loginUser,
        signInUser: loginUser,
        loginWithGoogle,
        signInWithGoogle: loginWithGoogle,
        logoutUser,
        placeOrder,
        executeTrade: placeOrder,
        executeBuy,
        executeSell,
        refreshPortfolio: async () => {
          if (!supabase) return;
          const {
            data: { user: authUser },
          } = await supabase.auth.getUser();
          if (authUser) await syncUserPortfolio(authUser);
        },
      }}
    >
      {children}
    </AuthWalletContext.Provider>
  );
}

export function useAuthWallet() {
  return useContext(AuthWalletContext);
}