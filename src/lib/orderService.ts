/**
 * TARQROOM Order Service
 *
 * 1. Sends ONLY [{ product_id, quantity, variant }] + customer details to the
 *    `create_tarqroom_order` Supabase Postgres RPC (zero client trust).
 * 2. Sends an EmailJS notification containing the finalized DB order code,
 *    total_amount, and direct hosted <img> preview links (no heavy attachments).
 * 3. Provides clipboard + Instagram DM helpers for manual payment handover.
 */

export interface RpcCartItemInput {
  product_id: string;
  quantity: number;
  variant?: string;
}

export interface PlaceOrderInput {
  items: RpcCartItemInput[];
  customer_name: string;
  customer_email: string;
  address: string;
  ig_handle?: string;
  note?: string;
}

export interface FinalizedOrderItem {
  product_id: string;
  title: string;
  variant: string;
  image_url: string;
  quantity: number;
  unit_price: number;
  line_total: number;
}

export interface FinalizedOrder {
  id: string;
  order_code: string; // e.g. "#TRQ-482"
  customer_name: string;
  customer_email: string;
  ig_handle: string;
  address: string;
  note: string;
  subtotal: number;
  total_amount: number;
  payment_status: "pending_verification" | "paid" | "cancelled";
  fulfillment_status: "queued" | "printed" | "handed_over";
  created_at: string;
  items: FinalizedOrderItem[];
}

const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

const EMAILJS_SERVICE_ID = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID ?? "";
const EMAILJS_TEMPLATE_ID = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ORDER_ID ?? "";
const EMAILJS_PUBLIC_KEY = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY ?? "";

export const IG_DM_URL = "https://ig.me/m/tarqroom";

/**
 * Formats the clipboard text shown when the customer clicks "COPY & OPEN IG DM".
 */
export function buildOrderClipboardText(orderCode: string): string {
  return `TARQROOM Order Code: ${orderCode} — Logged & ready for payment via Instagram DM.`;
}

/**
 * Calls the `create_tarqroom_order` Postgres RPC via Supabase REST API.
 * Pass `accessToken` if the user is signed in via Google Auth so `auth.uid()`
 * links the order to their profile.
 */
export async function createTarqroomOrder(
  input: PlaceOrderInput,
  accessToken?: string
): Promise<FinalizedOrder> {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    throw new Error(
      "Supabase env vars are missing. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY."
    );
  }

  // Strictly strip everything except product_id, integer quantity, and variant
  const sanitizedItems = input.items.map((item) => ({
    product_id: item.product_id,
    quantity: Math.max(1, Math.floor(Number(item.quantity))),
    variant: item.variant ?? "standard",
  }));

  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/create_tarqroom_order`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${accessToken ?? SUPABASE_ANON_KEY}`,
    },
    body: JSON.stringify({
      p_items: sanitizedItems,
      p_customer_name: input.customer_name.trim(),
      p_customer_email: input.customer_email.trim(),
      p_address: input.address.trim(),
      p_ig_handle: (input.ig_handle ?? "").trim(),
      p_note: (input.note ?? "").trim(),
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    const message =
      (data && (data.message || data.error_description || data.hint)) ||
      "Failed to log order.";
    throw new Error(message);
  }

  return data as FinalizedOrder;
}

/**
 * Builds clean HTML item cards with direct hosted <img> preview links
 * (no heavy email attachments).
 */
export function buildOrderItemsHtml(items: FinalizedOrderItem[]): string {
  return items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 8px;border-bottom:1px solid #2b2b2b;width:64px;vertical-align:top;">
          <img
            src="${escapeHtml(item.image_url)}"
            alt="${escapeHtml(item.title)}"
            width="56"
            style="display:block;width:56px;height:auto;border:1px solid #333;border-radius:2px;"
          />
        </td>
        <td style="padding:10px 8px;border-bottom:1px solid #2b2b2b;vertical-align:top;color:#f2ede4;font-family:monospace;font-size:12px;">
          <div style="font-weight:bold;">${escapeHtml(item.title)}</div>
          <div style="color:#9a948a;font-size:11px;margin-top:2px;">
            Variant: ${escapeHtml(item.variant)} &middot; Qty: ${item.quantity} &times; &#8377;${item.unit_price}
          </div>
          <div style="margin-top:4px;font-size:10px;">
            <a href="${escapeHtml(item.image_url)}" style="color:#d92b2b;text-decoration:none;">Open full image &rarr;</a>
          </div>
        </td>
        <td style="padding:10px 8px;border-bottom:1px solid #2b2b2b;text-align:right;vertical-align:top;color:#f2ede4;font-family:monospace;font-size:12px;font-weight:bold;">
          &#8377;${item.line_total}
        </td>
      </tr>`
    )
    .join("\n");
}

function buildOrderItemsText(items: FinalizedOrderItem[]): string {
  return items
    .map(
      (item) =>
        `• ${item.title} (${item.variant}) × ${item.quantity} = ₹${item.line_total}\n  Image: ${item.image_url}`
    )
    .join("\n");
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Triggers EmailJS REST API using the finalized DB order returned by Supabase.
 * No extra npm package required.
 */
export async function sendTarqroomOrderEmail(
  order: FinalizedOrder
): Promise<{ sent: boolean; mode: "live" | "preview" }> {
  const templateParams = {
    order_code: order.order_code,
    order_id: order.id,
    customer_name: order.customer_name,
    customer_email: order.customer_email,
    ig_handle: order.ig_handle || "Not provided",
    address: order.address,
    note: order.note || "None",
    subtotal: `₹${order.subtotal}`,
    total_amount: `₹${order.total_amount}`,
    payment_status: order.payment_status,
    item_count: String(order.items.reduce((sum, i) => sum + i.quantity, 0)),
    items_html: buildOrderItemsHtml(order.items),
    items_text: buildOrderItemsText(order.items),
    created_at: order.created_at,
  };

  if (!EMAILJS_SERVICE_ID || !EMAILJS_TEMPLATE_ID || !EMAILJS_PUBLIC_KEY) {
    if (typeof window !== "undefined") {
      console.info("[TARQROOM EmailJS Preview]", templateParams);
    }
    return { sent: true, mode: "preview" };
  }

  const res = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      service_id: EMAILJS_SERVICE_ID,
      template_id: EMAILJS_TEMPLATE_ID,
      user_id: EMAILJS_PUBLIC_KEY,
      template_params: templateParams,
    }),
  });

  if (!res.ok) {
    throw new Error(`EmailJS failed (${res.status}).`);
  }

  return { sent: true, mode: "live" };
}

/**
 * Triggers EmailJS customer confirmation ONLY after admin approves payment
 * and provides a dispatch date. Sends a clean HTML table of ordered items,
 * costs, total, and dispatch date.
 */
export async function sendOrderApprovedEmail(params: {
  order_code: string;
  customer_name: string;
  customer_email: string;
  address: string;
  total_amount: number;
  dispatch_date: string;
  items: FinalizedOrderItem[];
}): Promise<{ sent: boolean; mode: "live" | "preview" | "error"; error?: string }> {
  const templateParams = {
    order_code: params.order_code,
    customer_name: params.customer_name,
    to_email: params.customer_email,
    customer_email: params.customer_email,
    email: params.customer_email,
    address: params.address,
    dispatch_date: params.dispatch_date,
    total_amount: `₹${params.total_amount}`,
    item_count: String(params.items.reduce((sum, i) => sum + i.quantity, 0)),
    items_html: buildOrderItemsHtml(params.items),
    items_text: buildOrderItemsText(params.items),
  };

  if (!EMAILJS_SERVICE_ID || !EMAILJS_TEMPLATE_ID || !EMAILJS_PUBLIC_KEY) {
    return {
      sent: false,
      mode: "preview",
      error: "EmailJS env vars missing on this build (add them in Vercel + Redeploy).",
    };
  }

  const res = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      service_id: EMAILJS_SERVICE_ID,
      template_id: EMAILJS_TEMPLATE_ID,
      user_id: EMAILJS_PUBLIC_KEY,
      template_params: templateParams,
    }),
  });

  if (!res.ok) {
    const bodyText = await res.text().catch(() => "");
    return {
      sent: false,
      mode: "error",
      error: `EmailJS ${res.status}: ${bodyText || "Failed to send"}`,
    };
  }

  return { sent: true, mode: "live" };
}

/**
 * End-to-end checkout request: logs order securely via Supabase RPC ONLY.
 * NO email is sent here — emails are sent strictly when admin approves the
 * order request and enters a dispatch date (zero spam).
 */
export async function submitOrderAndNotify(
  input: PlaceOrderInput,
  accessToken?: string
): Promise<{
  order: FinalizedOrder;
  clipboardText: string;
  igDmUrl: string;
  emailMode: "pending_admin";
}> {
  const order = await createTarqroomOrder(input, accessToken);

  return {
    order,
    clipboardText: buildOrderClipboardText(order.order_code),
    igDmUrl: IG_DM_URL,
    emailMode: "pending_admin",
  };
}
