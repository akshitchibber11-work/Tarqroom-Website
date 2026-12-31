import { NextResponse } from "next/server";

const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const RESEND_API_KEY = process.env.RESEND_API_KEY ?? "";
const RESEND_FROM_EMAIL =
  process.env.RESEND_FROM_EMAIL ?? "TARQROOM <onboarding@resend.dev>";

const ADMIN_EMAILS = [
  "akshitchibber11@gmail.com",
  "tarqroom@gmail.com",
];

interface EmailItem {
  title: string;
  variant: string;
  image_url: string;
  quantity: number;
  unit_price: number;
  line_total: number;
}

function escapeHtml(value: string): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildItemsRowsHtml(items: EmailItem[]): string {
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

export async function POST(req: Request) {
  try {
    // 1. Verify caller is a signed-in TARQROOM founder admin
    const authHeader = req.headers.get("authorization") ?? "";
    const token = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (!token || !SUPABASE_URL || !SUPABASE_ANON_KEY) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userRes = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });

    if (!userRes.ok) {
      return NextResponse.json({ error: "Invalid session" }, { status: 401 });
    }

    const userJson = (await userRes.json()) as { email?: string };
    const email = (userJson.email ?? "").trim().toLowerCase();
    if (!ADMIN_EMAILS.includes(email)) {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }

    // 2. Ensure Resend server key is configured
    if (!RESEND_API_KEY) {
      return NextResponse.json(
        { error: "RESEND_API_KEY missing in Vercel Environment Variables." },
        { status: 500 }
      );
    }

    // 3. Parse order payload
    const body = (await req.json()) as {
      order_code: string;
      customer_name: string;
      customer_email: string;
      address: string;
      total_amount: number;
      dispatch_date: string;
      items: EmailItem[];
    };

    const html = `
      <div style="background:#0a0a0a;color:#f2ede4;padding:28px 24px;font-family:monospace;border:1px solid #2b2b2b;">
        <h2 style="margin:0 0 8px;color:#d92b2b;letter-spacing:0.08em;">ORDER ${escapeHtml(body.order_code)} CONFIRMED</h2>
        <p style="margin:0 0 14px;font-size:13px;color:#f2ede4;line-height:1.5;">
          The archive has your name now. Stand by while we seal what's yours.
        </p>
        <p style="margin:0 0 16px;font-size:12px;color:#9a948a;">
          Hi ${escapeHtml(body.customer_name)}, payment verified. Dispatch Date: <strong style="color:#f2ede4;">${escapeHtml(body.dispatch_date)}</strong>
        </p>
        <table style="width:100%;border-collapse:collapse;margin:16px 0;border-top:1px solid #2b2b2b;">
          ${buildItemsRowsHtml(body.items ?? [])}
        </table>
        <p style="font-size:14px;margin:16px 0 6px;"><strong>Total: &#8377;${Number(body.total_amount)}</strong></p>
        <p style="font-size:11px;color:#9a948a;margin:0;">Delivery: ${escapeHtml(body.address)}</p>
        <p style="font-size:10px;color:#555;margin:20px 0 0;letter-spacing:0.16em;">&mdash; TARQROOM ARCHIVE</p>
      </div>
    `;

    // 4. Send via Resend API
    const resendRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: RESEND_FROM_EMAIL,
        to: [body.customer_email],
        subject: `TARQROOM Order ${body.order_code} Confirmed — Dispatch ${body.dispatch_date}`,
        html,
      }),
    });

    const resendData = await resendRes.json().catch(() => ({}));
    if (!resendRes.ok) {
      const msg =
        (resendData && (resendData.message || resendData.error)) ||
        `Resend HTTP ${resendRes.status}`;
      return NextResponse.json({ error: msg }, { status: resendRes.status });
    }

    return NextResponse.json({ sent: true, id: resendData.id });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Email send failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
