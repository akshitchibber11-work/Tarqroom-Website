/**
 * Razorpay adapter for Pan-India UPI / Card / Wallet checkout.
 * Ready to wire to `checkout.razorpay.com/v1/checkout.js` + a Next.js
 * API route (`/api/razorpay/verify`) once your Razorpay keys are added.
 */

export const isRazorpayConfigured = Boolean(
  process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID
);

export interface MockPaymentResult {
  success: boolean;
  paymentId: string;
}

export async function triggerRazorpayCheckout(
  amountInRupees: number
): Promise<MockPaymentResult> {
  await new Promise((r) => setTimeout(r, 700));
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return {
    success: amountInRupees > 0,
    paymentId: `pay_TRQ_${suffix}`,
  };
}
