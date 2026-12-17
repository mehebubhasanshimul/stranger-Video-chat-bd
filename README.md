# Stranger Video Chat BD — Anonymous Stranger Chat

অপরিচিত মানুষের সাথে টেক্সট ও ভিডিও আড্ডা। সাইন-আপ নেই, চ্যাট সংরক্ষণ করা হয় না।

**Live:** https://stranger-video-chat-bd.onrender.com

Developer: MEHEBUB HASAN SHIMUL

## ফিচার

- 💬 টেক্সট চ্যাট + 📹 ভিডিও চ্যাট (WebRTC, সরাসরি পিয়ার-টু-পিয়ার)
- 👨👩 নিজের লিঙ্গ ও পছন্দের লিঙ্গ (ছেলে / মেয়ে / যে কেউ) সিলেক্ট
- 🇧🇩 দেশ সিলেক্ট: শুধু বাংলাদেশ / সারা বিশ্ব / নির্দিষ্ট দেশ
- ✏️ নাম / ডাকনাম (ঐচ্ছিক), আগ্রহ (interests) মিললে আগে ম্যাচ
- ⏭️ Next, End, ⚠ Report, 🚫 Block (ব্লক লোকালি সেভ থাকে)
- ⌨️ টাইপিং ইন্ডিকেটর, অনলাইন সংখ্যা
- 🔒 ১৮+ নিয়ম, চ্যাট সার্ভারে সেভ হয় না
- 🌐 বাংলা / English, মোবাইল-ফ্রেন্ডলি UI

## লোকালি চালানো

```bash
npm install
npm start
# http://localhost:3000
```

টেস্ট: `npm test`

## ডিপ্লয় (Render — ফ্রি, সুপারিশকৃত)

Socket.IO + WebRTC সিগন্যালিংয়ের জন্য স্থায়ী সার্ভার লাগে, তাই Render ভালো।

1. এই কোড GitHub রিপোতে পুশ করো।
2. [render.com](https://render.com) → New → Blueprint → রিপো সিলেক্ট করো (`render.yaml` নিজে পড়বে),
   অথবা New → Web Service → Build: `npm install`, Start: `npm start`।
3. ডিপ্লয় শেষে লিংক পাবে, যেমন `https://stranger-video-chat-bd.onrender.com`।

> ফ্রি প্ল্যানে সার্ভার ঘুমিয়ে পড়তে পারে; প্রথমবার খুলতে ৩০–৬০ সেকেন্ড লাগতে পারে।

## Vercel সম্পর্কে

Vercel serverless-এ স্থায়ী Socket.IO চলে না। চাইলে ফ্রন্টএন্ড (`public/`) Vercel-এ আর
ব্যাকএন্ড Render-এ রাখা যায় — তখন `public/app.js`-এ `io('https://তোমার-render-url')` বসাতে হবে।
সহজ পথ: পুরোটা Render-এই রাখো।

## ভিডিও নোট

- ক্যামেরা/মাইকের জন্য HTTPS লাগে (Render লিংকে HTTPS থাকে; localhost-এও চলে)।
- STUN সার্ভার ব্যবহার হয়েছে। কঠিন NAT-এ ভিডিও আটকালে TURN সার্ভার লাগতে পারে।

## নিরাপত্তা

- ১৮+ চেক, নিয়ম, রিপোর্ট/ব্লক আছে।
- মেসেজ সার্ভারে সংরক্ষণ করা হয় না (শুধু মেমোরিতে ম্যাচিং কিউ)।
- নিজের ফোন/ঠিকানা/পাসওয়ার্ড কাউকে দিও না।

## SEO ও শেয়ার
- Title/meta/OG/Twitter/canonical/JSON-LD (WebApplication + FAQ), `robots.txt`, `sitemap.xml` আছে।
- সাইটে WhatsApp/Facebook/Telegram শেয়ার ও লিংক কপি বাটন আছে।
- Google Search Console-এ সাইট যোগ করে sitemap জমা দিলে সার্চে আসবে।
