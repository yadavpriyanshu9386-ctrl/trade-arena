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

  // Load user profile, holdings, orders & global leaderboard from Supabase
  const syncUserPortfolio = useCallback(async (authUser) => {
    if (!authUser || !supabase) {
      setUser(null);
      setHoldings([]);
      setOrders([]);
      setDailyProgress([]);
      return;
    }

    try {
      // 1. Fetch or initialize profile
      let { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .single();

      if (!profile) {
        const fallbackName =
          authUser.user_metadata?.username ||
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

      // 2. Fetch active holdings, orders & leaderboard in parallel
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
      console.error('Supabase sync error:', err.message);
    }
  }, []);

  // Listen to Supabase Auth session lifecycle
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
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [syncUserPortfolio]);

  // Email/Password Registration (Strictly grants ₹1,00,000 once via DB trigger)
  async function registerUser({ username, identifier, password }) {
    if (!supabase) throw new Error('Supabase keys missing in .env');
    const cleanEmail = identifier.includes('@')
      ? identifier.trim().toLowerCase()
      : `${identifier.replace(/\D/g, '')}@tradearena.in`;

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: { username: username.trim() || 'Trader' },
      },
    });

    if (error) throw error;
    if (data?.user) {
      await syncUserPortfolio(data.user);
      showToast('Account created! ₹1,00,000 virtual capital granted.', 'success');
    }
    return data;
  }

  // Email/Password Sign-In
  async function loginUser({ identifier, password }) {
    if (!supabase) throw new Error('Supabase keys missing in .env');
    const cleanEmail = identifier.includes('@')
      ? identifier.trim().toLowerCase()
      : `${identifier.replace(/\D/g, '')}@tradearena.in`;

    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (error) throw error;
    if (data?.user) {
      await syncUserPortfolio(data.user);
      showToast('Authenticated! Live NSE/BSE session unlocked.', 'success');
    }
    return data;
  }

  // Google OAuth Sign-In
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

  // Secure Logout
  async function logoutUser() {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setHoldings([]);
    setOrders([]);
    showToast('Session locked securely.', 'info');
  }

  // ATOMIC SERVER-SIDE ORDER EXECUTION (Anti-Tamper RPC)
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
      return { success: false };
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

      // Refresh wallet, holdings & ledger immediately from PostgreSQL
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
      showToast(err.message || 'Order rejected by risk engine.', 'error');
      return { success: false, error: err.message };
    }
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
        registerUser,
        loginUser,
        loginWithGoogle,
        logoutUser,
        placeOrder,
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