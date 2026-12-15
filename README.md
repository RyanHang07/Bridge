# Bridge

Bridge turns a photo of an English doctor's visit note into a plain English summary for the family and short Vietnamese or Spanish medicine cards, with audio, for the elder. A portfolio project in AI product engineering and design.

This repo holds the web app: the landing page with its product demo, and a mock app that shows how the flow works.

## Run it

```
cd web
npm install
npm run dev        # http://localhost:3000
```

- `/` is the landing page. The hero is the mark scene: scrolling lands the Bridge mark on Mom's phone, then How it works plays the core flow in five steps (upload, confirm an unclear word, plain summary, Kevin approves, Bà listens). Then the card carousel, the research section and the footer.
- `/demo` is the early chat prototype. It needs `ANTHROPIC_API_KEY` in `web/.env.local` (never committed).

## Structure

```
web/
  app/                  routes: / (landing), /demo (chat prototype), /api/chat
  components/
    landing/            page sections; hero/ (mark scene, How it works), cards/ (carousel)
    app-screens/        mock app screens on Mom's phone
    ui/                 shared pieces: Mark, Dither, AudioPill
  content/              all copy and the Case 1 demo content
  lib/                  GSAP setup, motion and colour tokens, emergency keywords
```

## Test

```
cd web
npm run lint
npm test           # unit tests
npm run test:e2e   # builds, then Playwright (landing page)
```

## Data

Everything is synthetic. The demo note is a made-up visit note marked "SYNTHETIC". No real patient data, ever. Bridge explains a note; it never diagnoses or adds advice.
