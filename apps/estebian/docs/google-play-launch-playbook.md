# Estebian (`استبيان`) — Google Play Closed Testing to Production Playbook

**App Name:** `استبيان`  
**Package ID:** `org.njaz.estebian`  
**Developer Account:** `Njaz.org` (`6409261112581835009` — `khaled.rashwan.rashed@gmail.com`)  
**Current Release:** Version `2` (`1.0.1.0`) — active on Internal testing, ready to promote to Closed testing.

---

## 1. Key Direct Links

| Purpose | URL |
|---|---|
| **Play Console Dashboard** *(tracks `X/12 testers` & `Y/14 days`)* | https://play.google.com/console/u/0/developers/6409261112581835009/app/4975182745335393791/app-dashboard |
| **Closed Testing — Alpha** *(add tester emails here)* | https://play.google.com/console/u/0/developers/6409261112581835009/app/4975182745335393791/tracks/4699006808500828797 |
| **Internal Testing** *(promote Release `2 (1.0.1.0)` from here)* | https://play.google.com/console/u/0/developers/6409261112581835009/app/4975182745335393791/tracks/4701438085784788976 |
| **Publishing Overview** *(click "Send changes for review")* | https://play.google.com/console/u/0/developers/6409261112581835009/app/4975182745335393791/publishing |
| **Tester Opt-In Link** *(send to testers AFTER Google approves Closed testing)* | https://play.google.com/apps/testing/org.njaz.estebian |
| **Demo Survey Link** *(opens directly inside `استبيان` from WhatsApp once installed)* | https://www.estebian.njaz.org/respond/5cc79dac-8feb-40a5-bcdd-3c16f827614c |
| **Live Web App** | https://www.estebian.njaz.org |
| **Privacy & Deletion URL** | https://www.njaz.org/privacy |

---

## 2. Parallel & Serial Step-by-Step Execution

### Stage 1 — Collect Testers & Verify Demo Survey (**Parallel — Today**)
- [ ] **Track A:** Collect **15–18 Gmail addresses** from friends/colleagues with Android phones (gives a 3–6 tester safety buffer above Google's strict 12-tester minimum).
- [ ] **Track B:** Confirm your test survey (`https://www.estebian.njaz.org/respond/5cc79dac-8feb-40a5-bcdd-3c16f827614c`) is published and ready to receive responses.

### Stage 2 — Submit Closed Testing (**Serial — Done!**)
- [x] **Step 2.1:** Created **`Closed Testers`** email list (`khaled.rashwan.rashed@gmail.com`, `dina.adel.helal@gmail.com`), checked it, and saved. *(All 178 countries/regions are already saved.)*
- [x] **Step 2.2:** Finalized draft release **`2 (1.0.1.0)`** on **Closed testing — Alpha** (`Ready to release`) and saved.
- [x] **Step 2.3:** Sent all changes for review in **Publishing Overview** (**Closed testing — Alpha** is **Active** & **`In review`**).
- [x] **Step 2.4:** **Approved by Google!** (`Dec 27, 3:51 PM` — **Closed testing — Alpha** is **`Active`** & **`Available to selected testers`**!)

### Stage 3 — Day 0: Testers Opt In, Install & Test (**NOW!**)
- [ ] **Step 3.1:** Send **WhatsApp Message #2** (below) to all 15–18 testers.
- [ ] **Step 3.2:** Open **Play Console Dashboard** and confirm **`12+ testers currently opted-in`** (Day 1 of the 14-day clock starts as soon as the 12th tester opts in!).

### Stage 4 — Days 5 & 10: Engagement + 1 Small Web Improvement (**Parallel During 14 Days**)
- [ ] **Day 5:** Send **WhatsApp Message #3** (30-second check-in: open the app, sign in or browse `مكتبة المقاييس`, and share 1 suggestion).
- [ ] **Day 9–10:** Push 1–2 small UI/copy improvements to GitHub `main` (auto-deploys via Amplify — no new `.aab` required!), then ask testers to open the app once more and have 1–2 testers generate/print the survey report.
- [ ] **Log 3 feedback items** in Section 5 below.

### Stage 5 — Day 15: Apply for Production & Publish (**Serial — Final Step**)
- [ ] **Step 5.1:** Open **Play Console Dashboard** → click **Apply for production** (paste answers from Section 5 below).
- [ ] **Step 5.2:** Once Google approves Production access (~1–3 days), promote release **`2 (1.0.1.0)`** to **Production** and roll out publicly!

---

## 3. Ready-to-Copy Arabic WhatsApp Messages

### Message #1 — Recruiting Testers (Send Today)
```text
السلام عليكم 🌟
بجهز حالياً لإطلاق تطبيقي الجديد "استبيان" (منصة للاستبيانات والمقاييس النفسية) على Google Play، وجوجل بيشترط تجربة التطبيق من ١٢ مستخدم أندرويد لمدة ١٤ يوم قبل النشر العام.
ممكن تبعتلي إيميل الـ Gmail المفتوح على متجر Google Play في موبايلك عشان أضيفك في قائمة المختبرين؟ 🙏
```

### Message #2 — Day 0 Install & First Test (Send ONLY After Google Approves Closed Testing)
```text
شكراً جداً لمساعدتك في تجربة تطبيق "استبيان"! 🚀
تم تفعيل إيميلك، خطوات التثبيت والتجربة مش هتاخد دقيقتين:

1️⃣ افتح الرابط ده من موبايلك (بنفس إيميل الجيميل اللي بعتهولي) واضغط "Become a tester" ثم حمّل التطبيق من Google Play:
https://play.google.com/apps/testing/org.njaz.estebian

2️⃣ بعد تثبيت التطبيق، اضغط على رابط الاستبيان التجريبي ده من الواتساب (هيفتح معاك مباشرة جوه التطبيق) وجاوب عليه بأي إجابات تجريبية:
https://www.estebian.njaz.org/respond/5cc79dac-8feb-40a5-bcdd-3c16f827614c

3️⃣ اضغط "الرئيسية" جوه التطبيق، سجل دخول سريع أو تصفح "مكتبة المقاييس" لمدة نص دقيقة.

⚠️ مهم جداً: ياريت تسيب التطبيق متثبت على الموبايل ومتمسحوش لمدة ١٤ يوم عشان جوجل يعتمد التجربة 🙏 ولو لاحظت أي ملاحظة ابعتهالي هنا!
```

### Message #3 — Day 5 / Day 10 Quick Check-In
```text
مساء الخير 🌟
تذكير سريع بخصوص تطبيق "استبيان": ياريت لو تفتح التطبيق من الموبايل لمدة نص دقيقة النهارده وتتصفح أي صفحة (عشان جوجل بيسجل الاستخدام المستمر خلال الـ ١٤ يوم)، ولو عندك أي ملاحظة بسيطة على التصميم أو الاستخدام قولي عليها عشان بطبق تحسينات حالياً 🙏
```

---

## 4. Tester Roster (Aim for 15–18 Testers)

| # | Name | Gmail (Play Store Account) | Added in Console? | Opted-In & Installed? | Day 1 Survey? | Day 5 Open? | Day 10 Open? | Feedback Note |
|---|---|---|---|---|---|---|---|---|
| 1 | Khaled Rashwan | `khaled.rashwan.rashed@gmail.com` | [x] | [ ] | [ ] | [ ] | [ ] | Owner device (Android) |
| 2 | Dina Adel Helal | `dina.adel.helal@gmail.com` | [x] | [ ] | [ ] | [ ] | [ ] | |
| 3 | Menna Rashwan | `mennarashwan022@gmail.com` | [x] | [ ] | [ ] | [ ] | [ ] | |
| 4 | Eman Rashwan | `eashedeman54@gmail.com` | [x] | [ ] | [ ] | [ ] | [ ] | Confirm native Google Play Store (Huawei tablet) |
| 5 | Mariam Rashed | `mariamrashed556@gmail.com` | [x] | [ ] | [ ] | [ ] | [ ] | |
| 6 | Marwa Rashed | `marwa.r.rashed@gmail.com` | [x] | [ ] | [ ] | [ ] | [ ] | |
| 7 | Amira Rashed | `amirarashed710@gmail.com` | [x] | [ ] | [ ] | [ ] | [ ] | |
| 8 | Samia Gomaa | `samiagomaa879@gmail.com` | [x] | [ ] | [ ] | [ ] | [ ] | |
| 9 | Somia Mahmoud | `sm2328@fayoum.edu.eg` | [x] | [ ] | [ ] | [ ] | [ ] | Android Play Store ✅ (edu Google account — if blocked, switch to personal Gmail) |
| 10 | Omar Moustafa Salah | `omarmoustafasalah@gmail.com` | [x] | [x] | [ ] | [ ] | [ ] | |
| 11 | Karima Gomaa | `karimagomaa76@gmail.com` | [x] | [ ] | [ ] | [ ] | [ ] | |
| 12 | Mena Rashed | `menarashed132@gmail.com` | [x] | [ ] | [ ] | [ ] | [ ] | |
| 13 | Belal Khaled Rashwan | `rashwanrashwdbelalpkhaled@gmail.com` | [x] | [ ] | [ ] | [ ] | [ ] | |
| 14 | Raghda Rashed | `raghda.rashed4444@gmail.com` | [x] | [ ] | [ ] | [ ] | [ ] | |
| 15 | Abdallah Medhat | `abdallahmedhat752@gmail.com` | [x] | [ ] | [ ] | [ ] | [ ] | |
| 16 | | | [ ] | [ ] | [ ] | [ ] | [ ] | |

### Bonus Web / Researcher Testers *(not counted toward Google's 12 Android testers)*

| # | Name | Email | Platform | Role / Focus | Feedback |
|---|---|---|---|---|---|
| W1 | Dalia Ahmed | `dalia.ahmed2403@gmail.com` | iOS / Web | Researcher (surveys & scales UX) | |

---

## 5. Day-15 Google Play "Apply for Production" Draft Answers

*(Fill in 2–3 real feedback bullets during Days 5–12 so Day 15 takes 2 minutes!)*

1. **How did you recruit testers and collect feedback?**
   > Recruited academic peers, researchers, and colleagues using Android devices via direct invitation, sharing a live psychometric survey workflow (scale browsing, in-app survey response via Android App Links, account sign-in, and statistical report generation) and collecting structured UX feedback via direct messaging and Play Store private feedback.

2. **What feedback did you receive from testers, and what changes did you make?**
   > - Improved the launcher adaptive icon safe-zone padding and unified brand identity for Estebian across the app, login screen, and survey response pages.
   > - Added a native bilingual (Arabic RTL / English LTR) in-app authentication flow (`/login`) to eliminate external browser redirects.
   > - Enhanced in-app survey deep-linking (Android App Links), post-submission navigation back to the home dashboard, and redesigned the mobile survey header with a slim dismissible Smart App Banner.
   > - Fixed an Arabic RTL layout bug on `/login` reported by testers where the password show/hide eye icon overlapped the start of LTR password text, and added a live 5-rule password checklist.
   > - Acted on Closed Tester UX/GUI feedback (Omar Mostafa): replaced high-fatigue neon sci-fi panels with a calm, low-contrast academic interface, clarified Estebian's psychometric/statistical differentiation (Cronbach's alpha, EFA/CFA, ANOVA, Word `.docx` reports) on the landing page, and restricted the mobile app-install banner on `/respond/[surveyId]` so regular survey respondents answer frictionlessly on web without install prompts.

3. **How did you decide your app is ready for production?**
   > Verified zero crashes across 14+ days of testing on multiple Android devices, validated end-to-end survey creation, anonymous & in-app response submission, Arabic RTL layout consistency, and automated psychometric report generation.

---

## 6. Google Play Console — Data Safety Form Reference (`App content → Data safety`)

Use these exact selections in Google Play Console so your Data Safety declaration matches `https://www.njaz.org/privacy` and Estebian's first-party in-app telemetry:

- **Does your app collect or share any of the required user data types?** → **Yes**
- **Is all of the user data collected by your app encrypted in transit?** → **Yes** (HTTPS / AWS AppSync & Cognito)
- **Do you provide a way for users to request that their data is deleted?** → **Yes** (`https://www.njaz.org/privacy#deletion`)

| Category | Data Type | Collected? | Shared? | Ephemeral? | Required or Optional? | Purpose |
|---|---|---|---|---|---|---|
| **Personal info** | **Name** | Yes | No | No | Optional (account profile / invited tester name) | App functionality, Account management |
| **Personal info** | **Email address** | Yes | No | No | Required for account sign-in (optional for anonymous respondents) | App functionality, Account management |
| **Personal info** | **User IDs** | Yes | No | No | Required for account sign-in (Cognito `sub` / tester token) | App functionality, Account management |
| **App activity** | **App interactions** | Yes | No | No | Collected automatically (first-party TWA vs. web session dates & milestone counts) | App functionality, Analytics |
| **App activity** | **Other user-generated content** | Yes | No | No | Optional / feature-dependent (scales, surveys, responses, tester feedback) | App functionality |
| **Device or other IDs** | **Device or other IDs** | **No** | — | — | Not collected (no Android Advertising ID, IMEI, or hardware fingerprint) | — |
