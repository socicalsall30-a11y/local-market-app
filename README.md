# Local Market (लोकल मार्केट)

यह Next.js + Tailwind + Supabase पर बना वेब ऐप है।

## जरूरी बात: GitHub पर upload करने से वेबसाइट अपने-आप live नहीं होगी

यह सामान्य static HTML वेबसाइट नहीं, बल्कि Next.js ऐप है। इसलिए **GitHub Pages पर सीधे नहीं चलेगा**। आसान तरीका:

1. GitHub पर नया repository बनाएं।
2. इस ZIP को extract करें।
3. Extract किए हुए folder के अंदर की सभी files और folders repository के **root** में upload करें। `package.json` root में दिखना चाहिए।
4. GitHub में Commit changes करें।
5. [Vercel](https://vercel.com/) खोलें → GitHub से sign in → **Add New → Project** → अपना repository Import करें।
6. Framework `Next.js` अपने-आप detect होना चाहिए। Deploy से पहले Environment Variables में नीचे दिए गए 3 variables जोड़ें।
7. Deploy करें। Vercel आपको live website URL देगा।

## Supabase सेटअप (ऐप के login/database के लिए जरूरी)

1. [Supabase](https://supabase.com/) पर नया project बनाएं।
2. Supabase → SQL Editor खोलें।
3. इस repository की `supabase/schema.sql` file का पूरा SQL paste करके Run करें।
4. Supabase → Project Settings → API से Project URL और `anon` / publishable public key लें।
5. Vercel Project → Settings → Environment Variables में ये values जोड़ें:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR-ANON-PUBLIC-KEY
NEXT_PUBLIC_SITE_URL=https://YOUR-VERCEL-DOMAIN.vercel.app
```

6. तीनों variables जोड़ने के बाद Vercel में Redeploy करें।
7. Supabase → Authentication → URL Configuration में अपनी live website URL को Site URL और Redirect URLs में जोड़ें।

**सुरक्षा:** `service_role` key कभी भी `NEXT_PUBLIC_` variable में न डालें और GitHub पर upload न करें। केवल Supabase की public `anon` key इस्तेमाल करें।

## Local computer पर चलाना

Node.js 20 install करके project folder में:

```bash
npm install
cp .env.example .env.local
# .env.local में अपने Supabase values भरें
npm run dev
```

फिर browser में `http://localhost:3000` खोलें।

Production build check:

```bash
npm run build
```

## Repository में क्या होना चाहिए?

Upload के बाद repository के सबसे ऊपर `package.json`, `app/`, `components/`, `lib/` और `supabase/` दिखने चाहिए। `local-market-app/` नाम का एक और nested folder बनाकर उसके अंदर files न रखें।

## नोट

- `.env.example` केवल sample है; इसमें अपनी असली keys डालकर GitHub पर upload न करें।
- `.env.local`, `node_modules/` और `.next/` upload करने की जरूरत नहीं है।
- GitHub repository source code रखता है; Vercel वेबसाइट को build और host करता है।
