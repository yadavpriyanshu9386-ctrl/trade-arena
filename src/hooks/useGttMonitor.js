import { useEffect } from 'react';
import { useAuthWallet } from '../context/AuthWalletContext';

export function useGttMonitor(selectedSymbol, livePrice) {
  const { holdings, executeSell } = useAuthWallet();

  useEffect(() => {
    if (!livePrice || holdings.length === 0) return;

    const activeHolding = holdings.find((h) => h.symbol === selectedSymbol);
    if (!activeHolding) return;

    // Check GTT Stop-Loss Trigger
    if (activeHolding.stop_loss && livePrice <= activeHolding.stop_loss) {
      executeSell({
        symbol: activeHolding.symbol,
        price: livePrice,
        quantity: activeHolding.quantity,
        triggerReason: 'GTT_SL',
      });
      return;
    }

    // Check GTT Target Trigger
    if (activeHolding.target_price && livePrice >= activeHolding.target_price) {
      executeSell({
        symbol: activeHolding.symbol,
        price: livePrice,
        quantity: activeHolding.quantity,
        triggerReason: 'GTT_TARGET',
      });
    }
  }, [livePrice, selectedSymbol, holdings, executeSell]);
}