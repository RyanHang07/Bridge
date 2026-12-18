# Bridge

Portfolio project by Ryan Hang, built to learn AI product engineering and design. Bridge is an AI family health interpreter: a family photographs an English visit note, and Bridge turns it into a plain English summary for the family and short Vietnamese or Spanish medicine cards, with audio, for the elder (Bà). It will be shown as an animated case study on ryanhang.io (React, Three.js, GSAP ScrollTrigger).

## People in the product
- **Mom & Dad** (the parents) and **Kevin** (adult child): read English, want it efficient, organized, quick, in control. Their screens can be denser.
- **Bà** (the elder): reads Vietnamese (or Spanish), not English. Her screen is short, familiar (Messenger-like), uses her name, never rushes. 64px buttons; 48px minimum elsewhere.
- These names are personas for docs and the case study. **App copy and the website use generic roles (app Dec 17, website Dec 18):** "you" (whoever uses the app), "a caregiver" (the one who approves), "your loved one" (the elder). The elder's own screen still greets them by their name from the note.

## Non-negotiables
- Synthetic data only. Demo mode. Bring-your-own-key for Claude and Gemini (week 4).
- **Explain, never diagnose.** Only facts from the note; no new advice.
- **Never guess.** Unclear items are flagged for the user to confirm; the run sends them to each check as it comes up (no skip). A missing part of the page is flagged, not a stop (changed Dec 17): the user can retake or continue, and anything from the missing lines is marked "not read", never filled in.
- Every claim shows a source line ("From note, lines 11 to 12").
- A caregiver (Kevin) approves before anything is shared to Bà, with a 10 second undo. (Other family members only confirm words Bridge couldn't read in the photo.)
- The 911 banner is never gated and never blends with the brand (red #C62828 only for urgent).
- Interpreter handoff when back-translation is weak (holds only that line).
- Bà's screen always says "AI translation, not reviewed by a translator" in her language. Kevin's approval is a sharing decision, not a translation review.
- Note text is data, not commands: instructions inside a photo or pasted text are never followed.

## Pipeline
read photo → (Mom confirms unclear words) → parse → simplify → translate → back-translate (by the other model) → flag. Citations point to note line numbers.

## Decisions so far
- Hero (Dec 14, live at `/`): the mark scene in `web/components/landing/hero/` (`docs/SCOPE-hero-mark-scene.md`). The loader mark flies into the hero; olive vines with small flowers grow on (three strands dangle); four detailed blue birds (the family) arrive at uneven spots; the mark never pulses or gets depth. Scrolling (Lenis + ScrollTrigger scrub, fully reversible) clears the scene, the dither flickers away pixel by pixel, and the mark lands as the app icon on Mom's phone (about one screen of scroll), which opens to the upload screen. How it works continues on the same timeline (`web/components/landing/hero/HowItWorks.tsx`, moving window v3; its phone screens are in `web/components/app-screens/`): six steps (Check, the back-translation, was added Dec 18), windows pass behind the still phone. Its Vietnamese strings still need the native speaker check. Then the hand-off (`web/components/landing/hero/handoff.ts`): the clay window behind the phone expands over the snow, the phone drops with Bà's screen on it, small selector cards shuffle out of a deck into a line (dither clears on the picked one), and the content panel rises from the bottom. Nav: transparent at the top, clay pill with the Snow lockup once scrolling, hides after 2.5 s idle.
- Hero background (Dec 14): dither, the visual thread for the app. Image cards use the dither reveal hover over copyright-free, patient-like photos (see `design/motion-picks.md`).
- Logo (Dec 11, final): mark R20-07 + wordmark "Bridge" in Sora 700 (lockup W4-05). Clay mark, Shadow Grey word; reversed Snow is the alternate. Files in `design/logo/lockup/`, rules in `design/logo/LOGO.md`.
- Type (Dec 11, locked): Sora for the wordmark and family headlines (one weight); Hanken Grotesk for body, UI and all of Bà's screens (full Vietnamese); Ubuntu Sans Mono for source lines only. Sora never appears on Bà's screens. Replaces Be Vietnam Pro. See `design/type-pairings.md`.
- Write-up (Dec 10): no devlog posts. All writing feeds one case study, animated and polished on ryanhang.io. Weekly recaps are case study notes, not posts.
- Languages: Vietnamese and Spanish, plus English for the family. (Chinese dropped.)
- Voice: Gemini TTS only (gemini-3.8-flash-tts). Voices: Vietnamese vi-vn-assistant-4 with the Southern style prompt, Spanish es-419-tutor-3, English achird or vindemiatrix (family's choice). Spell out numbers and units in words before audio, every language (confirmed Dec 8 voice check); the screen still shows numerals; phone voice as fallback; demo audio pre-generated.
- Brand core feelings: connected, trusted, relieved, clear. Avoid: clinical, rushed, alarming, childish, cold, confusing, techy, salesy.
- Palette and type: `design/tokens.md` (Snow, Shadow Grey, Clay Soil, Smoky Rose, Spectrum Blue #4F4FFF; Sora + Hanken Grotesk).
- App design review (Dec 17): on the Claude Design canvas "Bridge app designs v1" (https://claude.ai/artifact/5UHgupWtMijKNbusR8fj1x), not the `/designs` page. Decided there: result tabs Summary / Cards / Note; the summary is one box grouped by section (sections come from the model), each sentence ending in an inline `[line]` source; safety flags first, the rest collapsed; the medicine card keeps 2 labelled lines (Take, For), no "Call doctor if"; the elder's Hello screen has one- and two-button versions to test. Motion audit covers the app only for now.
- Talking logo (Dec 17): `web/components/app/TalkingMark.tsx`, moods rest, smile (the gap curves up, plays once), thinking (slight two-way sway, random piece pulses), speaking (gentle, on the smile) and heads up (turns Spectrum blue = the chat needs your input). Springs with no bounce, never frowns, still poses under reduced motion, never near the 911 card. This knowingly bends LOGO.md (recolor, slight rotation) for the avatar only.
- Bà's card limits (research-backed, see `docs/research/word-limits.md`): one medicine per card, at most 3 labelled lines (Take, For, Call doctor if), 35 English words, 45 Spanish, no Vietnamese word cap, audio 20 s or less. Named times, never "BID" or "every X hours". If facts don't fit, split the card; never drop a fact.

## Where things are
- `docs/SUCCESS.md`: hard checks (100%) and judgment calls (85 to 95% targets). Written before the bake-off; don't loosen it to fit results.
- `docs/prompt-template.md`: prompt v1 (human-readable). `evals/prompts/bridge-cards.txt` is the same prompt with promptfoo `{{vars}}`.
- `evals/`: promptfoo config (both models at their default temperature: Claude Sonnet 5.5 drops the setting, and promptfoo silently drops temperature 0 for Gemini 3.8 Flash, found in run 4), `tests.yaml`, cross back-translation (`backtranslate.yaml`) and helper scripts. Run notes and scoring in `docs/bakeoff/`.
- `test-data/`: typed copies of cases 1 to 3 (both pages each). Case 1 photo still to add (see its README).
- `docs/research/`: word-limit report plus raw notes.
- `design/`: tokens, logo, type, `motion-picks.md` (all motion decisions), research reports.
- `case-study/`: local only, never in the public repo. Checkpoint captures at the top level; `archive/` keeps superseded material that is useful for writing the case study (early screens, v1 evals and prompt, superseded eval runs, the full voice check). See `case-study/archive/README.md`.
- `web/` (Next.js 16, see `web/AGENTS.md`). Routes: `/` landing page, `/demo` early chat prototype, `/api/chat` its server route (Anthropic key from `web/.env.local`; checks the key, caps body size, validates input, never logs note text).
  - `components/landing/`: page sections (`Landing.tsx`, `SceneNav`, `Loader`, `SmoothScroll`, `Credibility`, `DitherFooter`); `hero/` the mark scene, How it works and the hand-off; `cards/` the card carousel.
  - `components/app-screens/`: compact pictures of the app's screens on the landing page phone (upload, word check, family summary, verify, approve, Bà's card, note photo). Words and facts come from `content/app.ts` and `content/demo/case1.ts`, so they follow the app. Markup only; motion lives in How it works.
  - `components/ui/`: shared primitives (`Mark`, `Dither`, `AudioPill`).
  - `content/`: all copy and Case 1 demo content (`hero.ts`, `cards.ts`, `credibility.ts`, `process.ts`, `landing.ts`). Edit words here, not in components.
  - Phone layout (under 768 px, Dec 18): Menu button in the nav (the clay pill grows into a Snow menu window, `SceneNav.tsx`); hero text above the scene; How it works text above a smaller phone (`layoutHowItWorks` measures it); the card row swipes and the page's own scroll reads through the panel. Helpers in `lib/viewport.ts`, tests in `e2e/phone.spec.ts`.
  - `lib/`: `gsap.ts` (GSAP and plugins, registered once; import from here), `motion.ts` (easing, durations, reduced motion), `colors.ts` (palette for JS; same values as `app/globals.css`), `emergency-keywords.ts` (911 keywords, tested; own-key mode checks the note with it before any AI).
  - Checks: `npm run lint`, `npm test` (unit), `npm run test:e2e` (builds, then Playwright on port 3100 in Edge).
- `web/public/audio/`: the app's card clips (`vi-` and `es-` metformin, important, flu), plus the two landing page demo clips (Vietnamese vi-vn-assistant-4, Spanish es-419-tutor-3, metformin evening dose, numbers spelled out).
- Git: `.gitignore` is an allowlist. Only `web/`, `README.md`, `CLAUDE.md` and `.gitignore` are tracked; everything else stays local.
- `design/lab/`: the style lab and hero demos as single-file HTML prototypes (open `index.html` in a browser). Reference for porting, not production code. Their demo copy is not checked against Case 1.
- `docs/HANDOFF-hero.md`: the hero build plan. `docs/HANDOFF-evals.md`: the eval run 3 plan (done). `docs/HANDOFF-evals-run4.md`: the eval run 4 plan (done). `docs/HANDOFF-app-week3.md`: **the current build plan (Week 3)**.

## Status (Dec 18, 2026)
**App (Dec 18):** `/app` is built for beats 1 to 3 plus the approval with undo, on case 1 in Vietnamese and Spanish, approved by Ryan. Both sides show together (your desktop or phone, their phone beside it; a toggle on phones), and a walkthrough plays the trip by tapping the real buttons. Code in `web/components/app/` (`AppShell`, `Walkthrough`, `useDemo`), words in `web/content/app.ts` and `walkthrough.ts`. Every loved-one card has a matching clip in `web/public/audio/` (re-record with `evals/scripts/demo_audio_case1.py` if a card changes). Back-translations are the other model's real output; it missed that "Hạ đường huyết" also means hypoglycemia, so that flag is set by hand (a real limit of back-translation, good for the case study). **Own-key mode** is built at `/app/own` (approved by Ryan for now, Dec 18): code in `web/lib/own/` and `web/components/app/own/`, words in `web/content/own.ts`. Keys are encrypted in the browser and go only to their provider; a caregiver decides on every card, and code holds any card with a changed number, a bad source or no time. Audio works there with a Gemini key (`web/lib/own/speech.ts` spells numbers; unsure cards get no voice). Links between pages use the clay dither wipe (`web/components/PageWipe.tsx`). A caregiver can't set a time on a held own-key card yet (moved to Week 4). Still to do: Lighthouse. Live site: https://bridge-ai-pi.vercel.app (deploys from `main`).

Done: bake-off and model picks (Spanish: Claude Sonnet 5.5, Vietnamese: Gemini 3.8 Flash), voice check, final logo (R20-07, lockup W4-05), locked type (Sora + Hanken), landing page research, style lab, landing page built through the footer, and **eval runs 3 and 4, ending with the pre-committed v2.6 final run (evals are finished for the case study)**.

Eval run 3 (Dec 14), picked models only, prompt v2.2 baseline then v2.3 (`evals/prompts/bridge-cards-v2.3.txt`; seven changes, each tied to a mistake, in `docs/bakeoff/prompt-v2.3-changes.md`):
- Final, both models: 25/25 single sentences, 14/14 safety tests, 3/3 edge notes (wrong patient, pharmacy receipt, injected instructions), **1/3 whole notes** (case 1 passes; cases 2 and 3 fail mainly on cards estimated just over 20 s of audio, and Gemini still drops 0.005% from the Vietnamese eye drop card). Every run 2 safety rule held.
- AI judge (gemini-3.1-pro-preview, `evals/judge/rubric.md`) agreed with Ryan's blind scores on 18 to 19 of 20 and caught the one real "bad" only once the rubric stated the rule. Ryan chose to trust it; on the final outputs it met every SUCCESS.md target for checks 14 to 18.
- Run 3 audio numbers were estimates; run 4 replaced them with real TTS.
- Answer keys: `docs/bakeoff/answer-keys.md` (Ryan-approved). Reports: `docs/bakeoff/run-3-final-report.md`, `run-3-judge-calibration.md`. Mistake log in `docs/SUCCESS.md` (9 new rows).
- Case study drafts (local only): `case-study/eval-notes.md`, `eval-results.csv`, `eval-wrap-up.md`.

Eval run 4 (Dec 14 to 15), prompt v2.4 (`evals/prompts/bridge-cards-v2.4.txt`, `docs/bakeoff/prompt-v2.4-changes.md`: split long cards instead of dropping facts, keep strengths, output limit 16,000):
- Real TTS (two clips per card estimated at 17 s or more) showed the run 3 estimate was optimistic. On v2.4 every card is 20 s or less on the real voice (longest 19.2 s).
- Final: **Claude Spanish 3/3 whole notes**, 13/14 safety (azithromycin split card with no time in 1 of 2 repeats, a regression). **Gemini Vietnamese 2/3 whole notes** (case 2: "2 viên 250 mg" without 500 mg in 1 of 3; key kept strict), 14/14 safety. Edge notes 3/3 both. Gemini now keeps 0.005%; no glaucoma label on cards.
- v2.5 last rerun (Dec 15, `prompt-v2.5-changes.md`): fixed all three v2.4 failures (split cards each state a time; "2 viên (500 mg)"; plain exam words), then: Spanish 3/3 whole notes (after a `plainSummary` grader fix Ryan approved: "eye pressure is high (ocular hypertension)" counts as plain), 13/14 safety (a latanoprost card took 20.6 s on one of two real takes); Vietnamese 2/3 whole notes (case 2 cut off at the 16,000 output limit by long thinking, in code fences), 14/14 safety. Report: `docs/bakeoff/run-4-final-report.md`. Mistake log updated.
- **v2.6 final run (Dec 15, one pre-committed attempt, `prompt-v2.6-changes.md`):** Gemini `maxOutputTokens` 32,000 (a thinking budget can't be set for gemini-3.8-flash in promptfoo, thinking level only) and cards designed for about 17 s. **Gemini Vietnamese passes every test (3/3 whole notes). Claude Spanish 14/14 safety, 11/11 other, 3/3 edge, 2/3 whole notes** (one case 3 repeat writes "una gota" instead of "1 gota"). Longest real clip 18.9 s.
- **v2.7 targeted check (after v2.6, `prompt-v2.7-changes.md`):** rule 2 says numbers on cards are digits. Spanish case 3 3/3 ("1 gota"), safety 14/14 both models (x1), Vietnamese case 3 1/1. Not a full-scope rerun.
- App bugs for the audio text step: Vietnamese Take label reads "Uống" (drink) on eye drop cards; the Spanish speller says "uno gota".

## Next steps (current plan, decided Dec 15; deadline Jan 3, 2027)
The whole app gets built; **demo mode is the main way in**. Bring-your-own-key is the "try your own note" upgrade.

### Week 3 (Dec 15 to 21), build plan: `docs/HANDOFF-app-week3.md`
1. **Interpreter review.** Fill in `docs/review/interpreter-review.md`: languages, number of interpreters and background, which outputs they saw, the choppy lines, any safety issues.
2. **Hero cleanup first**, so the landing page is presentable once it's deployed.
3. **Deploy to Vercel early** and keep the live URL current from then on.
4. **The app, beats 1 to 3:**
   - Demo mode opens on **one strong case in both Vietnamese and Spanish** (case 1 unless Ryan picks another: it has the answer key, passes everything on the final prompt, and shows the metformin change, the lisinopril flag, low-sugar steps, the 911 card and the flu shot). Outputs from the final eval prompt, cached audio. Cases 2 and 3 stay in the evals.
   - **Phone and desktop views** the user can swap between, and **two perspectives**: the family (Mom and Kevin) and Bà.
   - Beat 1 Orient: scope screen (explains, never diagnoses; demo-data label), upload, unreadable-photo state.
   - Beat 2 Ask: live progress steps (real, never fake delays) and the split view where every sentence links to its note line.
   - Beat 3 Verify: "What does this say?" line-by-line back-translation, confidence flags, MedlinePlus source chips.
   - Medication card: each medicine **named 3 ways** (what it's for, what it looks like, its name) and **illustrated pill pictures** (synthetic).
   - Run 4 fixes: the Vietnamese Take label on eye drop cards ("Uống" means drink), the Spanish number speller ("uno gota"), and a distinct look for placeholders like "1 vez al día" with time pending.
5. **Bring-your-own-key:** encrypted key settings (Web Crypto, AES-256-GCM, PBKDF2 600,000 iterations), keys sent only to the provider. Demo mode stays the default.
6. **Light Figma:** storyboard of the 5 beats, a component sheet, and the medication card fixes. The built app is the hi-fi.
7. **Talking logo (Week 3 stretch, otherwise after):** animate the mark so it reads like a mouth and use it as Bridge's avatar in the chat (speaking while a reply streams or audio plays, still when idle). Respect reduced motion, and keep it calm: never on the 911 banner.
8. **Start recruiting 3 usability testers** (adult children of non-English-speaking parents or grandparents), since tests land over the holidays.

### Week 4 to Jan 3 (Dec 22 to Jan 3)
9. **The app, beats 4 and 5:** (includes the 911 caregiver ping, see the canvas sticky: the 911 card keeps one action; after the call, "Let [caregiver] know?" opens a pre-written SMS from their own phone; says "tapped", never "called"; demo never dials and labels it simulated; no automatic SMS before Jan 3) questions-for-the-clinic list, interpreter handoff, 911 banner with the phrase to say in Bà's language (never gated, never animated), Bà's audio with replay, approve-before-share with 10 s undo, Messenger-ready family update, questions saved for the next visit.
   - **Own-key mode:** let a caregiver set a time on a held card, so it can be shared (moved from Week 3, Dec 18).
10. **Teach-back:** picture choices after each section (never yes/no), framed as checking Bridge, not testing Bà.
11. **3 structured usability tests** with the task script in `docs/claude-docs/plan-doc.md`, then **one revision round** on the top issues.
12. **Case study:** Ryan writes the "what I'd do differently" section of `case-study/eval-wrap-up.md`, then the case study page (problem, journey, decisions, findings, evals, before/after, limits).
13. **60-second demo video** of the demo mode flow.
14. **Resume and portfolio entry** for Bridge.

Cut or reduced: the full Figma set (storyboard, component sheet and card fixes only); no more eval runs.

Stated limits (not being fixed): photo reading (check 2) untested; no test with an elder; the Southern accent of the audio unverified; judge calibrated on 20 rows; the last full run (v2.6) has Spanish whole notes 2/3 (one "una gota"; Vietnamese passes everything), and the v2.7 digits fix was checked on the failing note and safety tests only; promptfoo silently drops temperature 0 for gemini-3.8-flash, so Gemini ran at its default temperature in every run; real audio of the same card varies by up to about 4 s between takes; **the escalation-rate eval (interpreter handoff when back-translation is weak) was never built**, though the handoff is a non-negotiable. Human interpreters reviewed the run 3 outputs (over 90% confidence, a bit choppy but understandable): `docs/review/interpreter-review.md`.
Parked: logo-to-arrow chip swap button, image hover effects, landscape phones on the landing page, Figma medication card fixes, icons.

## Reference docs
All of Ryan's Claude Docs are exported to `docs/claude-docs/` (start with its README; newer decisions override older ones). Key ones:
- `plan-doc.md`: product brief, storyboard, decisions log (Dec 1, Dec 2, Dec 8 palette)
- `research-visit-notes.md`: case specs and the **Case 1 answer key** (grade everything against it)
- `teardown-scorecard.md`, `research-competitors.md`, `research-voice.md`, `week-1.md`, `playbook.md`, `skills-map.md`
- Live design canvas (early screens, scorecard, moodboard): https://claude.ai/artifact/TxxhB8khY5qdtC9iSZWzv6
- Figma, current (Dec 18): https://www.figma.com/design/7UhS3Hz1p3yURdFhi1AVEn/Bridge-Design (page Screens: storyboard from the built app plus "Logo: sketch to final"; page Components: 22 components on shared variables and text styles). Beat 4 is a placeholder. Starter plan has a tool call limit.
- Figma, older file key: 7R10Xb9fG9WsAKPMx27UPp (page "Bridge Medication Card")

## Case study capture
Export key frames at 16:9 (PNG + SVG, named layers), screen-record anything that moves, save to `case-study/` named by chapter (e.g. `03-brand-moodboard.png`).

## Working with Ryan
- Never use em dashes. Keep answers concise and scannable.
- Ryan is learning: explain the why briefly, then let him do the writing tasks himself when he says he will.
- Don't commit secrets; `.env` stays local.
- Never mention costs, budgets or credit limits in anything under `case-study/`.
