<p align="center">
  <a href="https://baqtek.fkdc60.workers.dev/a"><img src="docs/desktop.jpg" alt="Baqtek on desktop" width="640"></a>
  &nbsp;&nbsp;
  <a href="https://baqtek.fkdc60.workers.dev/a"><img src="docs/mobile.png" alt="Baqtek on mobile" width="188"></a>
</p>

<div align="center">
  <img src="assets/header.svg" alt="Baqtek - باقتك" width="100%">
</div>

# Baqtek

Egyptian mobile plans are sold under dozens of names at wildly different sizes, and nobody can tell which one is actually the cheapest for them. Baqtek takes your real monthly usage and returns the cheapest plan from Vodafone, Orange, e& (Etisalat) and WE that covers it, cheapest first, each one linking to the carrier's own page.

**Live site:** https://baqtek.fkdc60.workers.dev

The interface is Arabic and RTL, built for a phone first. The code, commits and this file are in English.

## What it does

- You enter three numbers: gigabytes per month, minutes per month, and the most you are willing to pay.
- For each of the four carriers it picks the cheapest plan that covers both numbers, sorts the four by price, and says why that plan won.
- If nothing covers your usage, it says so and shows the closest plan per carrier with the share of your usage it covers.
- A second page lists every plan in one filterable table: by carrier, by price ceiling, by minimum data, by plan type, sortable by price, data or minutes.
- Every plan carries a link to the page it was read from.

## How the matching works

Two kinds of plans are in the data, and they are matched differently.

**Fixed plans** publish a data quota and a minutes quota. They cover a usage when both quotas are at least what you asked for.

**Unit plans** (Vodafone Flex and e& Hekaya Mixat) publish a number of flexes or mixes instead of two quotas. One unit buys one megabyte or one minute, and a minute to another network costs five units. To keep the comparison honest Baqtek assumes the worst case for those plans: every minute you asked for is charged at five units. A unit plan covers you when

```
gigabytes * 1024 + minutes * 5 <= units
```

That is stricter than a real bill will usually be, so a unit plan never looks better than it is.

Prices are monthly in EGP. Where a carrier quotes a price before tax, the plan says so and the price is shown as published.

## Where the numbers come from

Every plan was read from the carrier's own page on **2026-12-08**. Nothing is estimated, and a plan that could not be read on the official site is not in the file.

| Carrier | Plans | Source pages |
| --- | --- | --- |
| Vodafone | 10 | [RED plans](https://web.vodafone.com.eg/en/vodafone-red1), [Flex](https://web.vodafone.com.eg/en/widget/vodafone-flex) |
| Orange | 5 | [PREMIER](https://shop.orange.eg/en/tariff-plans/orange-premier) |
| e& (Etisalat) | 10 | [Hekaya Mixat](https://www.etisalat.com.eg/portal/Mobile/hekaya-mixat), [Emerald](https://www.etisalat.com.eg/portal/Mobile/emerald) |
| WE | 16 | [Club](https://te.eg/en/personal/mobile/control-we-club), [Tazbeet](https://te.eg/en/personal/mobile/control-tazbeet), [Mix](https://te.eg/en/personal/mobile/control-we-mix), [Gold](https://te.eg/en/personal/mobile/we-mobile) |

The date is shown in the interface too. Plans and prices change without notice, so the site tells the visitor the data is a snapshot and to confirm the price on the carrier's page before subscribing.

## Design

The interface was built from references, not from memory. Three real pages were opened in a browser and studied as screenshots before a line of CSS was written: [Wise's compare page](https://wise.com/gb/compare/) for a paper canvas and numbers set very large, [Linear's pricing page](https://linear.app/pricing) for structure carried by 1px rules instead of cards, and [Tamara's Arabic home page](https://www.tamara.co/ar) for Arabic RTL hierarchy. What came out of them is written down in [`design/style.json`](design/style.json) as tokens, type scale, layout rules, component rules, motion rules and copy rules, and `public/styles.css` follows that file.

The short version: ink on warm paper, one accent colour used only for savings and coverage, structure from hairlines instead of shadows and rounded panels, prices and quotas set large with tabular figures, no entrance animations, no gradients. Arabic RTL with logical properties everywhere, numbers kept LTR inside RTL text, mobile first at 390px.

The palette has a light and a dark set behind the same tokens; the toggle in the header remembers the choice and starts from the system preference.

## Layout

| Path | What it is |
| --- | --- |
| `public/index.html` | The calculator: usage in, cheapest plan per carrier out |
| `public/plans.html` | Every plan in one filterable table |
| `public/data.js` | The plan dataset, one object per plan, each with its source URL |
| `public/app.js` | The matching engine and the results rendering |
| `public/plans-page.js` | Filters and sorting for the table |
| `design/style.json` | The style the interface follows, extracted from the reference screenshots |
| `src/worker.js` | The Cloudflare Worker that serves the site |
| `scripts/build.mjs` | Inlines `public/` into the worker bundle |
| `assets/header.svg` | The README header image, stored in the repo, no outside service |

## Run it locally

```bash
node scripts/build.mjs
npx wrangler dev
```

## Deploy

```bash
node scripts/build.mjs
CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... bash scripts/deploy.sh
```

`scripts/build.mjs` inlines every file in `public/` into `dist/assets.js` and stamps the HTML with a build id, so a deploy is live immediately instead of waiting on a browser cache.

## Adding or updating a plan

Add one object to `public/data.js`:

```js
{
  id: 'we-club-37',
  carrier: 'we', family: 'Club', type: 'control',
  name: 'WE Club 37', price: 37,
  dataGB: 1, minutes: 400,
  source: 'https://te.eg/en/personal/mobile/control-we-club',
  notes: 'الدقيقة على شبكة وي = 1، وعلى أي شبكة تانية = 5 دقايق من الرصيد',
}
```

Unit plans use `units`, `unitLabel`, `dataMBPerUnit` and `unitsPerMinute` instead of `dataGB` and `minutes`. Then move the `updated` date at the top of the file, rebuild and deploy.

<img src="assets/divider.svg" width="100%" alt="">

<div dir="rtl" align="right">

## باقتك

باقات الموبايل في مصر بتتباع بأسماء كتير وأحجام مختلفة، ومحدش عارف أنهي واحدة أرخص له فعلًا. باقتك بياخد استهلاكك الحقيقي في الشهر ويطلعلك أرخص باقة من فودافون وأورنج واتصالات ووي بتغطيه، مرتبة من الأرخص، وكل باقة بلينك لصفحتها على موقع الشركة.

**الموقع:** https://baqtek.fkdc60.workers.dev

الواجهة عربي و RTL ومصممة للموبايل الأول. الكود والكوميتات والملف ده بالإنجليزي.

## بيعمل إيه

- بتدخل تلات أرقام: جيجا في الشهر، دقايق في الشهر، وأقصى مبلغ تقدر تدفعه.
- لكل شركة من الأربعة بيختار أرخص باقة بتغطي الرقمين، ويرتب الأربعة بالسعر، ويقول ليه الباقة دي كسبت.
- لو مفيش باقة بتغطي استهلاكك، بيقولك كده، ويعرض أقرب باقة عند كل شركة ونسبة اللي بتغطيه من استهلاكك.
- صفحة تانية فيها كل الباقات في جدول واحد بتفلتره: بالشركة، بأقصى سعر، بأقل جيجا، بنوع الباقة، وترتبه بالسعر أو الجيجا أو الدقايق.
- كل باقة معاها لينك للصفحة اللي اتقرت منها.

## الحساب بيمشي إزاي

في نوعين باقات في البيانات، وكل نوع بيتحسب بطريقة مختلفة.

**الباقات الثابتة** بتعلن جيجا ودقايق. بتغطيك لما الاتنين يكونوا قد اللي طلبته أو أكتر.

**باقات الوحدات** (فليكس فودافون وميكس اتصالات) بتعلن عدد وحدات بدل حاجتين. الوحدة بتشتري ميجا أو دقيقة، والدقيقة على شبكة تانية بتاخد خمس وحدات. عشان المقارنة تبقى أمينة، باقتك بيفترض أوحش حالة للباقات دي: كل دقيقة طلبتها محسوبة بخمس وحدات.

```
الجيجا * 1024 + الدقايق * 5 <= الوحدات
```

ده أقسى من الفاتورة الحقيقية في الغالب، فباقة الوحدات مش هتبان أحسن من حقيقتها.

الأسعار شهرية بالجنيه. ولو الشركة كاتبة السعر قبل الضريبة، الباقة بتقول كده والسعر بيتعرض زي ما اتنشر.

## التصميم

التصميم اتبني من مراجع حقيقية، مش من الذاكرة. اتفتحت تلات صفحات واتفرجنا عليها سكرين شوت قبل ما يتكتب سطر CSS: صفحة المقارنة بتاعة Wise (ورق فاتح وأرقام كبيرة)، صفحة الأسعار بتاعة Linear (خطوط رفيعة بدل كروت)، والصفحة العربية بتاعة تمارا (ترتيب عربي RTL). اللي طلع منهم مكتوب في `design/style.json`، و`public/styles.css` بيمشي على الملف ده.

باختصار: حبر على ورق، لون واحد بس للفرق والتغطية، الخطوط الرفيعة هي اللي بتفصل، الأسعار كبيرة وبأرقام ثابتة العرض، مفيش حركات ولا تدرجات. عربي RTL، والأرقام LTR جوه النص العربي، والموبايل الأول.

في باليت فاتح وغامق على نفس المتغيرات، والزرار اللي فوق بيفتكر اختيارك وبيبدأ من إعداد النظام.

## الأرقام جاية منين

كل باقة اتقرت من صفحة الشركة نفسها يوم **2026-12-08**. مفيش أرقام مقدّرة، وأي باقة مش موجودة على الموقع الرسمي مش موجودة في الملف.

| الشركة | عدد الباقات | الصفحات |
| --- | --- | --- |
| فودافون | 10 | [باقات RED](https://web.vodafone.com.eg/en/vodafone-red1)، [فليكس](https://web.vodafone.com.eg/en/widget/vodafone-flex) |
| أورنج | 5 | [PREMIER](https://shop.orange.eg/en/tariff-plans/orange-premier) |
| اتصالات e& | 10 | [حكاية ميكسات](https://www.etisalat.com.eg/portal/Mobile/hekaya-mixat)، [إميرالد](https://www.etisalat.com.eg/portal/Mobile/emerald) |
| وي | 16 | [كلوب](https://te.eg/en/personal/mobile/control-we-club)، [تظبيط](https://te.eg/en/personal/mobile/control-tazbeet)، [ميكس](https://te.eg/en/personal/mobile/control-we-mix)، [جولد](https://te.eg/en/personal/mobile/we-mobile) |

التاريخ ده ظاهر في الواجهة كمان. الباقات والأسعار بتتغير من غير إعلان، فالموقع بيقول للزائر إن البيانات لحظة معينة وإنه يأكد السعر على صفحة الشركة قبل ما يشترك.

## الملفات

| المسار | إيه ده |
| --- | --- |
| `public/index.html` | الحاسبة: تدخل استهلاكك، تطلع أرخص باقة لكل شركة |
| `public/plans.html` | كل الباقات في جدول واحد بفلترة |
| `public/data.js` | بيانات الباقات، كل باقة ليها لينك مصدرها |
| `public/app.js` | محرك المقارنة وعرض النتايج |
| `public/plans-page.js` | الفلترة والترتيب في الجدول |
| `src/worker.js` | الـWorker اللي بيخدم الموقع على Cloudflare |
| `scripts/build.mjs` | بيحط ملفات `public/` جوه الـWorker |
| `assets/header.svg` | الهيدر المتحرك، متخزّن جوه الريبو، مفيش أي سيرفس برّه |

## تشغيله عندك

```bash
node scripts/build.mjs
npx wrangler dev
```

## النشر

```bash
node scripts/build.mjs
CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... bash scripts/deploy.sh
```

`scripts/build.mjs` بيحط كل ملفات `public/` جوه `dist/assets.js` وبيحط رقم بناء في الـHTML، فالنشر بيظهر على طول من غير ما يستنى كاش المتصفح.

## إضافة باقة أو تحديثها

زوّد كائن واحد في `public/data.js`:

```js
{
  id: 'we-club-37',
  carrier: 'we', family: 'Club', type: 'control',
  name: 'WE Club 37', price: 37,
  dataGB: 1, minutes: 400,
  source: 'https://te.eg/en/personal/mobile/control-we-club',
  notes: 'الدقيقة على شبكة وي = 1، وعلى أي شبكة تانية = 5 دقايق من الرصيد',
}
```

باقات الوحدات بتستخدم `units` و`unitLabel` و`dataMBPerUnit` و`unitsPerMinute` بدل `dataGB` و`minutes`. وبعدها غيّر تاريخ `updated` في أول الملف، وابني وانشر تاني.

</div>
