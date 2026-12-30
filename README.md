# BriefReady

BriefReady turns a client's message into an editable project brief. It separates commitments from open decisions, builds a deliverables checklist and helps you choose which question to ask first.

**HackTheFuture · Round 2** | Team `YDM^2` | Athang N B · Manipal Institute of Technology · CSE (AI), third year

## Try a review

Paste this request into BriefReady and select **Review request**.

> We need an online store. We need customers to browse products, add items to their cart, create accounts and track their orders. Cash on delivery is definitely required. We might add online payments later.
>
> Our budget is ₹50,000, although we cannot spend more than ₹35,000 under any circumstances. We want to launch within three weeks, but there's no strict deadline.

A useful first question here is **“Should we plan around the ₹35,000 cap, and what does the ₹50,000 figure cover?”** Choosing either amount without asking could change the entire estimate.

| Section | What to look for |
| --- | --- |
| Confirmed | The client wants a store, product browsing, a cart, accounts, order tracking and cash on delivery. |
| Unclear | Online payments might be deferred. The spending figures conflict. Three weeks is a target with some flexibility. |
| Missing | The client hasn't said who supplies product photos or approves the launch. Reviewers can add gaps the system misses. |

Expand a finding to check its source, edit the wording or change its category. Use **Copy questions** to send the open decisions to the client. When a reply comes in, enter it and approve it. Check the deliverables and use **Copy full brief** before refreshing. Edits last only for the current page session.

## How “Ask first” works

Each open question gets four ratings from 0 to 5. Gemini can suggest ratings, and local rules supply estimates when ratings are unavailable. The reviewer can adjust the relative importance of each factor.

| Factor | Default weight | What it measures |
| --- | ---: | --- |
| Scope | 35 | How much work could change? |
| Cost | 25 | How much could the estimate change? |
| Dependencies | 25 | How many other decisions are waiting on this answer? |
| Urgency | 15 | How soon is the answer needed? |

The score is the weighted average rating multiplied by 20, rounded to the nearest integer. For example, ratings of 4, 5, 5 and 4 give **90/100** with the default weights. High starts at 70, medium at 40. Ties keep their original order.

Changing the sliders recalculates the order locally without another model call. The score measures the priority of asking a question, not confidence in the answer.

## Run locally

Use Node.js 24 with npm and Git. From a terminal run

```sh
git clone https://github.com/AthangNB/BriefReady.git
cd BriefReady
npm ci
npm run dev -- --hostname 127.0.0.1
```

Open [127.0.0.1:3000](http://127.0.0.1:3000). Local review runs in the browser and needs no API key.

### Optional Gemini review

1. Create a file named `.env.local` beside `package.json`.
2. Add the line below, replacing the placeholder with your own key.
3. Restart the development server and tick **Use Gemini for this request**.

```dotenv
GEMINI_API_KEY=replace_with_your_key
```

Keep the key server-side. Never commit the file or prefix the variable with `NEXT_PUBLIC_`. For Vercel, set `GEMINI_API_KEY` in the project's environment variables and deploy again.

Enabling Gemini sends the request through the Next.js server to Google Gemini. Use local review for material you cannot share with an external service. If the API fails or the response fails validation, BriefReady displays a notice and uses local review.

## Implementation

BriefReady uses Next.js App Router, React, TypeScript and CSS, with deployment on Vercel.

| File | Responsibility |
| --- | --- |
| [app/page.tsx](app/page.tsx) | Request input, source navigation, editable findings, client replies, checklist and clipboard output |
| [app/api/review/route.ts](app/api/review/route.ts) | Server-side Gemini request, structured response validation and source quotation checks |
| [app/review.ts](app/review.ts) | Local analysis and shared rules for selected conflicts and explicit feature lists |
| [app/priority.ts](app/priority.ts) | Rating validation, weighted scores and question ordering |

## Checks

Run these from the project root with Node.js 24. The regression tests use local inputs and simulated model findings. They do not consume Gemini quota.

```sh
node tests/priority.mjs
node tests/constraints.mjs
node tests/deliverables.mjs
npm run build
```

## Limitations

Requests are limited to 6,000 characters. Local rules recognise a limited set of English phrases. Gemini can group features differently across runs or leave **Missing** empty even when decisions remain open. A matching quote helps the reviewer trace a finding, but the reviewer still needs to check its meaning against the original message.

## Round 3 plans

- **Coverage checks** — Check project-specific decisions such as content ownership, acceptance criteria and launch responsibilities. Let reviewers mark irrelevant questions as inapplicable.
- **Client review links** — Let clients respond to selected questions directly and let the project owner approve replies before changing the brief.
- **Version history** — Compare revisions and flag changes to scope, spending limits and deadlines after each client response.
