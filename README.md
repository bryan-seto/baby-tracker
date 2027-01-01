# Baby tracker

**A baby log for the whole family that saves the time on the first tap. Details can wait until your hands are free.**

**[Try the demo](https://bryan-seto.github.io/baby-tracker/demo/)**

![Three phone screens: today's milk and sleep with the next milk and bedtime, the amount buttons after one tap on Add milk, and a sleep being timed while two entries wait to be finished](docs/images/demo.png)

This repo is a public showcase: the product thinking, a demo to try, and a readable version of the forecast rules. The live app is in a private repo because baby records are personal. Everything here uses a made-up baby and made-up people.

## The problem

Parents often have to log milk, sleep and diapers at the worst possible moments: during a feed, or just as the baby falls asleep. Every extra field means more time looking at a phone.

Popular baby trackers already record all of this. This one aims for less work at the moment of logging, on any phone.

## How it works

| You do | The app does |
|---|---|
| Tap **Add milk** and walk away | Saves the time and keeps it under "To finish" |
| Tap **Add milk**, then 150 | Saves the time, then the amount. Two taps in all |
| Tap **Sleep**, later **Awake** | Times the sleep |
| Log it late | One tap for 5 or 15 minutes ago, or type the time |
| Forget to tap Awake | After a long nap, asks when the baby woke up |
| Look at the page | Shows today's milk and sleep, and when the next ones are likely |
| Log with no internet | Keeps the entry on the phone and sends it later (live app only) |

Everyone in the family sees the same log, and each entry shows who added it. The live app opens only with a family code or an approved Google account.

## Product decisions

1. **Save first, ask later.** The time is the part people forget, so the first tap saves it.
2. **One web page, not phone shortcuts.** iPhone shortcuts were quicker for one person but left out anyone on Android.
3. **The baby's own pattern first.** Forecasts use recent days, with published ranges for the baby's age as limits.
4. **Help people stop.** As the baby grows, the app asks whether you still need to log diapers, milk and sleep.

The options, trade-offs and known gaps are in [Product decisions](docs/product-decisions.md).

## Try it

[Open the demo](https://bryan-seto.github.io/baby-tracker/demo/) in your browser, ideally on a phone. There's nothing to install, and nothing you tap leaves the page.

To run the tests (Node 22 or later):

```bash
npm install
npm test
```

## What's in the code

| File | What it does |
|---|---|
| [`src/forecast.js`](src/forecast.js) | Today's totals, the next milk and sleep, and when to suggest stopping |
| [`demo/store.js`](demo/store.js) | The made-up week, kept in the page |
| [`demo/app.js`](demo/app.js) | The screens and buttons |

The live app is plain HTML, CSS and JavaScript with a Postgres database. Its storage, sign-in and hosting aren't included here.

## Status

Live since December 2026, and still in early use. The forecasts are a guide for tired parents, not medical advice.

## My role

I'm a product manager, and I vibe coded this with AI. I decided what to build, set the requirements and made the product decisions. AI tools wrote most of the code.

[LinkedIn](https://www.linkedin.com/in/bryansetozhanyuan/)
