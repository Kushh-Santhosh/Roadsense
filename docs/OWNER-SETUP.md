# RoadSense Owner Setup Guide

This guide covers the **OWNER STEPS** that require your accounts or credentials. Never paste secret keys into chat — put them directly into `.env.local` (which is git-ignored).

---

## 1. Supabase Project (Local vs. Hosted)

### Option A: Local Supabase (Recommended for immediate local testing)
1. Start **Docker Desktop** on your MacBook.
2. Let Antigravity run `supabase start` and `supabase db reset`. This launches a local Postgres + PostGIS + Auth + Storage stack with zero accounts required.

### Option B: Hosted Free Supabase Project
1. Go to [supabase.com](https://supabase.com) and create a new free project named `roadsense` (region: Mumbai `ap-south-1`).
2. Copy the **Project URL** and **anon public key** into `.env.local`:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://<your-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
   SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>
   NEXT_PUBLIC_DEMO_MODE=true
   ```
3. Keep `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` only — never commit it or share it in chat.

---

## 2. Google Sign-In (OAuth)
1. Open [Google Cloud Console](https://console.cloud.google.com/) → **APIs & Services → Credentials → Create Credentials → OAuth client ID** (Web application).
2. Add your Supabase callback URL as an Authorized Redirect URI:
   - Hosted: `https://<your-ref>.supabase.co/auth/v1/callback`
   - Local: `http://127.0.0.1:54321/auth/v1/callback`
3. In Supabase Dashboard → **Authentication → Providers → Google**, paste the Client ID and Client Secret and enable the provider.
4. Set `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true` in `.env.local`.

---

## 3. Custom Email Sender (Before Real Users)
Supabase's built-in email sender is rate-limited to a few emails per hour (fine for development). Before onboarding real Bengaluru riders:
1. Create a free [Resend](https://resend.com) account and verify your sending domain.
2. In Supabase Dashboard → **Project Settings → Authentication → SMTP Settings**, enable Custom SMTP with Resend's host (`smtp.resend.com`, port `465`, user `resend`, password = your Resend API key).
3. Update the **Magic Link / OTP** email template in Supabase Auth to show the RoadSense logo and the 6-digit `{{ .Token }}` code prominently.
