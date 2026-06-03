# TEST.md — Build the experience-engine sandbox

## Purpose

You are building an **isolated test page** to prototype Aria's audio-visual experience engine — the synchronized environment that makes a journey *feel* like a journey. This is a sandbox. It exists so we can get the engine right *before* it touches anything real.

**Hard rule: do not modify any existing page, component, or shared file.** Not the landing page, not `globals.css`, not `tailwind.config.ts`, nothing in production. This work is additive and quarantined. If you genuinely need a design token that doesn't exist, add a *new* one — never edit or remove an existing one. When the sandbox is approved, we'll integrate deliberately; until then it stays sealed off.

## Where it lives

- Route: `/sandbox/experience` (or `/lab/experience` — pick one, keep it obviously non-production).
- All sandbox code lives in its own directory, e.g. `app/sandbox/experience/` plus a colocated `components/` folder inside it. Nothing leaks into the shared component tree.
- Not linked from any nav. Reachable only by typing the URL.

## What it must demonstrate

A single playable **episode** — use *Devotion, Stop 01* (the full content is in `devotion-stop-01.md`). The sandbox should let us click through the entire episode and feel the engine working:

1. **The container in order:** threshold → Act I (3 questions) → the turn → Act II (2 questions) → the reveal → comedown. Each is a distinct screen/state.
2. **The environment shifting with the arc** — palette, the chrome heart, and audio all changing *together* as the episode advances. This is the whole point of the sandbox.
3. **Separate-then-reveal** mechanics on at least one question, so we can feel the seal → reveal beat.

This is a feel test, not a content test. The content is already written; we're validating the *engine*.

## The core architecture: one clock, three subscribers

Build this correctly from the start, because it's the foundation everything later depends on.

There is **one master timeline**. It does not store media; it stores **state**. The current state is a small object, e.g.:

```
{
  phase: "actI_q2",        // threshold | actI_q1..q3 | turn | actII_q1..q2 | reveal | comedown
  intensity: 0.4,          // 0..1 — how "full" the environment is
  warmth: 0.55,            // 0..1 — cool/dark vs warm/close
  heartDistance: 0.6,      // 0..1 — far vs near
  heartGlow: 0.4           // 0..1 — dim vs luminous
}
```

Three systems **subscribe** to this state and interpret it. They never talk to each other — only to the state:

- **Environment (visual):** the Three.js chrome heart + background gradient read `warmth`, `heartDistance`, `heartGlow`, `intensity` and render accordingly. Port the existing heart/gradient logic as the starting point; make its parameters driven by state instead of hardcoded.
- **Audio:** layered stems (see below) fade in/out based on `phase` and `intensity`.
- **Content:** renders the question/screen for the current `phase`.

Advancing the episode = changing the state object once. All three respond. Build a `useExperienceState` hook (or equivalent) as the single source of truth.

Define the episode as an ordered list of **named states** — one per phase — each a snapshot of the values above. Transitions between states are **slow eased interpolations** (multi-second lerps), so the environment *drifts* rather than cuts. Exception: the **turn** is a more pronounced transition — still continuous, not a hard cut, but decisive. Nothing in the system should ever rupture or snap.

## Audio — v1 approach

- Use **layered stems on a continuous bassline**, not crossfading whole tracks. The bassline/pulse stem plays unbroken from threshold to comedown — it's the "held floor." Other stems (pads, warmth, texture) fade in and out as the episode advances.
- Use the **Web Audio API**, with **Tone.js** to manage playback, looping, and stem volume automation.
- For the sandbox, placeholder stems are fine — use simple royalty-free ambient loops or synthesized tones *purely as stand-ins* to prove the layering works. Real commissioned music comes later; the sandbox just needs to prove the stem-fade architecture.
- **v1 scope:** stems fade on state change with crafted eased volume automation. The music should *feel* like one continuous evolving piece.
- **Explicitly deferred to v2 — do NOT build now:** beat-locked / frame-accurate sync between audio and visuals against a shared musical grid. v1 syncs on *state change*, not on *beat*. Note this in a code comment so it isn't "fixed" later by mistake.

## Visual / environment notes

- The chrome heart **stays a heart** at every resting state — it is the brand anchor. It expresses the arc through **distance, rotation speed, and glow** only. Far/dim/slow at the threshold; near/luminous/still at the reveal.
- The background gradient and the heart's reflected colour are driven by the journey's accent palette. *Devotion* uses the rose palette — base `rgb(150,28,58)`, drifts `rgb(230,160,180)` and `rgb(196,130,150)`. Wire the palette in as data so other journeys can swap it.
- **The reveal strips back:** environment dims toward intimate near-black, the heart stills completely, audio reduces to near-silence (ideally just the bassline, or less). The most important moment is the quietest one — protect it.
- **The turn:** the one pronounced environment shift of the episode. The journey's accent colour blooms in, the audio texture *opens* (a new stem enters — it does not "drop"), the heart moves decisively closer. Optional/stretch: prototype the heart slowly *unwinding into a flowing chrome ribbon and re-forming* across the turn transition. If it's too much for the sandbox, skip it and just note where it would go — it's a post-v1 signature feature, not required here.

## Attention model — keep this in mind while building

The screen should be **expressive at transitions and quiet during the moments.** While a couple is answering a question or reading a reveal, the environment should be calm and nearly still — motion is a claim on attention, and during the connecting we want the couple looking at *each other*, not the screen. Save visible movement for the transitions between phases.

## Reference files

- `devotion-stop-01.md` — the episode content (threshold copy, questions, turn copy, reveal, comedown, soundtrack/pacing notes per phase). This is the script for the sandbox.
- `START.md` — the overall frontend architecture and design-system rules. Follow its design-system discipline even in the sandbox: tokens, no hardcoded values, shared primitives.
- `aria-landing.html` — the existing landing page; the chrome heart + animated gradient logic to port lives here. **Reference only — do not modify it.**

## Build order

1. Scaffold the `/sandbox/experience` route, fully isolated.
2. Build the `useExperienceState` hook + the ordered named-state list for *Devotion* Stop 01.
3. Build the Environment subscriber: port the heart + gradient, make every parameter state-driven.
4. Build the Audio subscriber: Tone.js, layered placeholder stems, eased volume automation on state change.
5. Build the Content subscriber: render each phase's screen from `devotion-stop-01.md`.
6. Wire the advance control so clicking through changes state once and all three respond.
7. Verify the full episode plays threshold → comedown with the environment breathing correctly and the turn landing as the one pronounced shift.

## Definition of done

We can open `/sandbox/experience`, play *Devotion* Stop 01 start to finish, and *feel* the environment, audio, and content moving as one synchronized body — with the turn as the single pronounced moment and the reveal stripped back to near-silence. Nothing outside the sandbox directory has been touched.