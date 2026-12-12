# Owner order alerts: manual setup

The code and migration are prepared, but the database migration and provider dashboards have **not** been run or changed. Background push will not deliver until the manual steps below are complete.

## 1. Apply the migration manually

In the Supabase SQL Editor for the Local Market project, run the complete file:

`supabase/migrations/20261212_owner_order_alerts.sql`

Run it after `supabase/migrations/03_PROFILE_DELIVERY_WHATSAPP.sql` and `supabase/migrations/20261203_security_hardening.sql`. It is designed to be re-runnable. It adds order contact/distance snapshots, ETA, an owner-checked acceptance RPC, and owner-scoped push-subscription storage. **This repository workflow does not execute the SQL.**

The existing `create_order_secure(p_shop_id,p_items,p_delivery_type,p_address,p_payment)` signature and database-authoritative order pricing/delivery calculations remain unchanged. New orders snapshot the customer's currently saved profile phone and straight-line distance; historical orders are not backfilled. Profile phone values are unverified user-provided contact information.

## 2. Generate and configure VAPID keys

Generate an application-server key pair locally (do not commit generated keys):

```sh
npx web-push generate-vapid-keys
```

In Vercel Project Settings → Environment Variables, add these for Production (and Preview if wanted):

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | VAPID public key from the generated pair |
| `VAPID_PRIVATE_KEY` | VAPID private key from the generated pair |
| `VAPID_SUBJECT` | A valid contact such as `mailto:socicalsall30@gmail.com` |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase project's service-role/secret key; server-side only |
| `PUSH_WEBHOOK_SECRET` | A long random secret used only by the webhook and server route |

`NEXT_PUBLIC_SUPABASE_URL` should point to the same Supabase project. The service-role key, VAPID private key and webhook secret must not use a `NEXT_PUBLIC_` prefix and must never be placed in browser code or source control. Redeploy after setting the variables.

## 3. Configure the Supabase Orders INSERT webhook

In Supabase Database Webhooks, create an HTTP `POST` webhook on schema `public`, table `orders`, event `INSERT`:

- Endpoint: `https://local-market-app.vercel.app/api/push/notify`
- Header: `x-local-market-webhook-secret: <the exact PUSH_WEBHOOK_SECRET value configured in Vercel>`
- Request body: the standard database webhook JSON payload (must include `type`, `schema`, `table`, and `record.shop_id`, `record.id`, `record.status`).

The route ignores non-order, non-INSERT, and non-pending payloads. It sends a generic notification body and does not include a customer's phone or address. Expired subscriptions are removed when the push provider reports 404/410.

## 4. Enable on each owner's device

After deployment and the migration/webhook setup, sign in as the shop owner and choose **Enable Order Ringtone & Background Alerts** on a shop page. Allow browser notifications. Keep the site open for the foreground Hindi voice phrase and chime. Push delivery in the background also depends on the browser/OS, network, permission and device notification settings. On iOS, Web Push generally requires the site to be installed to the Home Screen and opened as a PWA.

The Hindi phrase and chime are foreground-only. When the app is closed or the device is locked, the service worker can display an OS notification, but custom spoken audio/chime cannot be relied on; notification sound is controlled by the operating system.

## What the owner UI provides

- Realtime pending-order count with blinking basket/bell links and a blue check badge.
- New Orders, Accepted / Delivered and Cancelled Orders tabs on `/shop/orders` and the shop-owner profile.
- Server-snapshotted customer distance/contact, read-only item prices and delivery charge, an ETA choice on acceptance, reject and delivered actions, and Call/WhatsApp links when the order has a saved customer phone.
