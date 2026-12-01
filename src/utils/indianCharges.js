export function calculateOrderCharges(price, quantity, type = 'BUY', productType = 'CNC') {
  const grossValue = Number((price * quantity).toFixed(2));
  if (grossValue <= 0) {
    return {
      grossValue: 0,
      brokerage: 0,
      stt: 0,
      stampDuty: 0,
      sebiCharges: 0,
      dpCharges: 0,
      gst: 0,
      totalCharges: 0,
      netAmount: 0,
    };
  }

  // CNC (Delivery): ₹0 brokerage, 0.1% STT (Buy & Sell), ₹15.93 DP charge on Sell
  // MIS (Intraday): ₹20 or 0.03% brokerage (whichever lower), 0.025% STT (Sell only), ₹0 DP charge
  const brokerage =
    productType === 'MIS'
      ? Number(Math.min(20, grossValue * 0.0003).toFixed(2))
      : 0;

  const stt =
    productType === 'MIS'
      ? type === 'SELL'
        ? Math.round(grossValue * 0.00025)
        : 0
      : Math.round(grossValue * 0.001);

  const stampDuty =
    type === 'BUY'
      ? Math.round(grossValue * (productType === 'MIS' ? 0.00003 : 0.00015))
      : 0;

  const exchangeTxn = Number((grossValue * 0.0000325).toFixed(2));
  const sebiCharges = Number((grossValue * 0.000001).toFixed(2));
  const dpCharges = productType === 'CNC' && type === 'SELL' ? 15.93 : 0;

  const gst = Number(((brokerage + exchangeTxn + sebiCharges + dpCharges) * 0.18).toFixed(2));
  const totalCharges = Number(
    (brokerage + stt + stampDuty + exchangeTxn + sebiCharges + dpCharges + gst).toFixed(2)
  );

  const netAmount =
    type === 'BUY'
      ? Number((grossValue + totalCharges).toFixed(2))
      : Number((grossValue - totalCharges).toFixed(2));

  return {
    grossValue,
    brokerage,
    stt,
    stampDuty,
    sebiCharges,
    dpCharges,
    gst,
    totalCharges,
    netAmount,
  };
}