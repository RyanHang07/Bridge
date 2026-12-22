# Bridge

Bridge turns a photo of an English doctor's visit note into a plain English summary for the family and short Vietnamese or Spanish medicine cards, with audio, for a loved one who doesn't read English. A portfolio project in AI product engineering and design.

**Live:** https://bridge-ai-pi.vercel.app

## What's here

- `/` is the landing page. Scrolling lands the Bridge mark on a phone, then How it works plays the flow in six steps: upload the note, check an unclear word, the plain summary, check the translation, a caregiver approves, and your loved one listens. Then the cards, the research section and the footer.
- `/app` is the demo, and the main way in. It replays one made-up visit note (in Vietnamese and Spanish) from your side and your loved one's side, on desktop or phone, with a walkthrough you can tap through: setup, the summary, questions about the note, the translation check, approval, the cards, and a short check that the cards made sense. No key needed.
- `/app/own` is "try your own note": bring your own Claude and/or Gemini key. Keys are encrypted in your browser and sent only to their own provider. A caregiver decides on every card, and cards with a changed number, a bad source or no time are held.
- `/references` lists the research behind the design.

## Run it

```
cd web
npm install
npm run dev        # http://localhost:3000
```

No keys are needed for the landing page or the demo. `/demo` (an early chat prototype), `/designs` and `/api/chat` only run in development and need `ANTHROPIC_API_KEY` in `web/.env.local` (never committed).

## Structure

```
web/
  app/                  routes: / (landing), /app (demo), /app/own (own key), /references
  components/
    landing/            page sections; hero/ (mark scene, How it works), cards/ (carousel)
    app/                the app: shell, walkthrough, talking mark, medicine card, screens/, own/
    app-screens/        compact app screens on the landing page phone
    ui/                 shared pieces: Mark, Dither, AudioPill
  content/              all copy, plus the case 1 demo data in demo/
  lib/                  GSAP setup, motion and colour tokens, 911 keywords; own/ for own-key mode
  e2e/                  Playwright: landing, phone layout, app, chat, own key, keyboard, reduced motion
```

## Test

```
cd web
npm run lint
npm test           # unit tests (911 keywords, chat answers, own-key mode)
npm run test:e2e   # builds, then Playwright
```

## Data and safety

Everything is synthetic. The demo note is a made-up visit note marked "SYNTHETIC". No real patient data, ever. Bridge explains a note; it never diagnoses or adds advice, every claim shows the note line it came from, unclear words are checked by a person, and the 911 card is never gated. Translations are AI translations, labelled as not reviewed by a translator.
