import { useState, useEffect } from 'react';
import { Trophy, Medal, Flame, Users } from 'lucide-react';
import { useAuthWallet } from '../context/AuthWalletContext';

export default function LeaderboardPage() {
  const { user } = useAuthWallet();
  const [serverPlayers, setServerPlayers] = useState([]);

  useEffect(() => {
    fetch('/api/leaderboard')
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (Array.isArray(data)) setServerPlayers(data);
      })
      .catch(() => {});
  }, [user]);

  // Baseline benchmark bots + Real registered players from backend
  const benchmarkBots = [
    { identifier: 'bot_1', username: 'NiftyWhale_99', virtual_balance: 148920, total_trades: 24, win_count: 18 },
    { identifier: 'bot_2', username: 'RakeshSwingPro', virtual_balance: 132450, total_trades: 19, win_count: 13 },
    { identifier: 'bot_3', username: 'DalalStreetQueen', virtual_balance: 119800, total_trades: 15, win_count: 10 },
    { identifier: 'bot_4', username: 'AlphaBreakout', virtual_balance: 108640, total_trades: 11, win_count: 7 },
  ];

  // Merge server players (avoiding duplicate if user is already in serverPlayers)
  const merged = [...serverPlayers];
  if (user && !merged.some((p) => p.identifier === user.identifier)) {
    merged.push(user);
  }

  const allTraders = [...merged, ...benchmarkBots].sort(
    (a, b) => Number(b.virtual_balance) - Number(a.virtual_balance)
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="glass-panel rounded-2xl p-6 border border-pink-400/30 shadow-pink-glow flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-orange-500/20 text-orange-400">
            <Trophy className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-white">Arena Swing Leaderboard</h2>
            <p className="text-xs text-pink-200/70">
              Ranked by Net Virtual Coins • Strict ₹1,00,000 Starting Capital
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#070709] border border-pink-500/25 text-xs text-pink-200 font-bold">
          <Users className="w-4 h-4 text-orange-400" />
          Active Traders: {allTraders.length}
        </div>
      </div>

      <div className="glass-panel rounded-2xl border border-pink-400/25 overflow-hidden">
        <div className="divide-y divide-white/5">
          {allTraders.map((trader, index) => {
            const isMe = user && trader.identifier === user.identifier;
            const winRate =
              trader.total_trades > 0
                ? Math.round((trader.win_count / trader.total_trades) * 100)
                : 0;
            const netReturn = Number(trader.virtual_balance) - 100000;

            return (
              <div
                key={trader.identifier || trader.username}
                className={`flex items-center justify-between p-4 md:px-6 transition ${
                  isMe ? 'bg-pink-500/15 border-l-4 border-orange-500' : 'hover:bg-white/5'
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className="w-8 text-center font-extrabold text-sm">
                    {index === 0 ? (
                      <Medal className="w-6 h-6 text-yellow-400 mx-auto" />
                    ) : index === 1 ? (
                      <Medal className="w-6 h-6 text-gray-300 mx-auto" />
                    ) : index === 2 ? (
                      <Medal className="w-6 h-6 text-amber-600 mx-auto" />
                    ) : (
                      <span className="text-gray-400">#{index + 1}</span>
                    )}
                  </div>

                  <div>
                    <p className="font-bold text-white flex items-center gap-2">
                      {trader.username}
                      {isMe && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-orange-500 text-white font-extrabold">
                          YOU
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-gray-400">
                      Trades: {trader.total_trades} • Win Rate: {winRate}%
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-base md:text-lg font-extrabold text-white flex items-center justify-end gap-1">
                    <Flame className="w-4 h-4 text-orange-400" />
                    ₹{Number(trader.virtual_balance).toLocaleString('en-IN')}
                  </p>
                  <p
                    className={`text-xs font-bold ${
                      netReturn >= 0 ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {netReturn >= 0 ? '+' : ''}₹{netReturn.toLocaleString('en-IN')} P&L
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}