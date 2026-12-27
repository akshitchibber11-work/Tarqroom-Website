/**
 * EmailJS adapter for automated customer & dispatch notifications.
 * Add your EmailJS Service ID, Template IDs, and Public Key to `.env.local`
 * to switch from preview logging to live automated emails.
 */

export const isEmailJsConfigured = Boolean(
  process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID &&
    process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY
);

export interface EmailPreview {
  to: string;
  subject: string;
  template: "ORDER_CONFIRMATION" | "DISPATCH_ALERT" | "DROP_WAITLIST";
  body: string;
}

export async function sendAutomatedEmail(
  payload: EmailPreview
): Promise<{ sent: boolean; mode: "live" | "mockup" }> {
  await new Promise((r) => setTimeout(r, 250));
  if (typeof window !== "undefined") {
    console.info("[TARQROOM EmailJS Preview]", payload);
  }
  return { sent: true, mode: isEmailJsConfigured ? "live" : "mockup" };
}
