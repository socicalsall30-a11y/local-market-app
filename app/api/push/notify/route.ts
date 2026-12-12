import { createClient } from "@supabase/supabase-js";
import { sendNotification, setVapidDetails, type PushSubscription } from "web-push";
import { timingSafeEqual } from "node:crypto";

export const runtime = "nodejs";

type DatabaseWebhook = {
  type?: string;
  table?: string;
  schema?: string;
  record?: { id?: string; shop_id?: string; status?: string } | null;
};

type StoredSubscription = {
  id: string;
  subscription: PushSubscription;
};

function safeEqual(actual: string, expected: string): boolean {
  const actualBytes = Buffer.from(actual);
  const expectedBytes = Buffer.from(expected);
  return actualBytes.length === expectedBytes.length && timingSafeEqual(actualBytes, expectedBytes);
}

export async function POST(request: Request) {
  const webhookSecret = process.env.PUSH_WEBHOOK_SECRET;
  if (!webhookSecret) return Response.json({ error: "Push webhook is not configured" }, { status: 503 });
  const suppliedSecret = request.headers.get("x-local-market-webhook-secret") ?? "";
  if (!safeEqual(suppliedSecret, webhookSecret)) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!publicKey || !privateKey || !subject || !supabaseUrl || !serviceRoleKey) {
    return Response.json({ error: "Web Push or Supabase server configuration is incomplete" }, { status: 503 });
  }

  let body: DatabaseWebhook;
  try {
    body = await request.json() as DatabaseWebhook;
  } catch {
    return Response.json({ error: "Invalid JSON webhook payload" }, { status: 400 });
  }
  if (body.schema !== "public" || body.table !== "orders" || body.type !== "INSERT" || !body.record?.shop_id || body.record.status !== "pending") {
    return Response.json({ delivered: 0, skipped: true });
  }

  setVapidDetails(subject, publicKey, privateKey);
  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await admin.from("owner_push_subscriptions")
    .select("id,subscription").eq("shop_id", body.record.shop_id);
  if (error) return Response.json({ error: "Could not load owner push subscriptions" }, { status: 500 });

  const subscriptions = (data ?? []) as StoredSubscription[];
  const payload = JSON.stringify({
    title: "New Local Market order",
    body: "A customer placed an order. Tap to review it.",
    url: "/shop/orders?tab=new",
    tag: `local-market-order-${body.record.id ?? "new"}`,
  });

  const settled = await Promise.allSettled(subscriptions.map(async (row) => {
    try {
      await sendNotification(row.subscription, payload, { TTL: 60 * 60 * 12 });
      return "sent" as const;
    } catch (pushError) {
      const statusCode = typeof pushError === "object" && pushError !== null && "statusCode" in pushError
        ? Number((pushError as { statusCode?: number }).statusCode)
        : 0;
      if (statusCode === 404 || statusCode === 410) {
        await admin.from("owner_push_subscriptions").delete().eq("id", row.id);
      }
      throw pushError;
    }
  }));

  const delivered = settled.filter((result) => result.status === "fulfilled").length;
  return Response.json({ delivered, attempted: subscriptions.length });
}
