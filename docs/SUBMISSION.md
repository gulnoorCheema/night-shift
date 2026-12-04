# Devpost submission draft: Night Shift

Working draft. Update the bracketed parts before submitting. Everything in the Kiro section must
stay true to what actually happened (see `docs/kiro-logs/`).

---

## Checklist (deadline Fri Dec 4, 2:00 PM PT)
- [ ] Category: **Costume Contest**; bonus: **Best Student Project** (+ Social Blitz / Blog if time)
- [x] Public GitHub repo with MIT license visible in the About section, `.kiro/` committed (not ignored)
- [x] Live URL: https://night-shift-fawn.vercel.app
- [ ] Demo video < 3:00, public on YouTube, no copyrighted music (our audio is generated in code)
- [ ] Description (below)
- [ ] Kiro write-up (below)
- [ ] Student details for every member: LinkedIn, student email, year + degree, school

---

## Tagline
A haunted study room that keeps you focused. Keep the candle lit.

## Description

**The problem.** Late-night studying gets lost to tab-switching. A timer counting down in the corner
is easy to ignore; it carries no weight.

**Night Shift** turns a focus session into a place you don't want to disturb: a cinematic,
candlelit study room rendered in real time with WebGL. Its rule is that every spooky element is
a working control, so the costume *is* the interface:

- **The candle is your timer.** The wax melts as time passes. Click it to light or pause the
  session; the flame gutters when paused and is snuffed out, with rising smoke, for breaks.
- **Ghosts are your distractions.** Leave the tab mid-session, and when you return a ghost has
  drifted into the room. Fog thickens with each one. Finish the session and they're banished.
- **The window sky is your daily goal.** The moon crosses the night as you complete sessions;
  reach your goal and dawn breaks over the desk.
- **The grimoire** holds tonight's task, written on its open page.
- **The bookshelf is your history.** Every finished session becomes a tome you can browse.
- **The ledger** tracks nights survived, focused minutes this week and ghosts per session.
- **Sound is generated live** with the Web Audio API: rain, wind, candle crackle and a bell when a
  session ends.

It's private by design (no accounts, everything stays in your browser), keyboard-first
(Space, B, M, L), respects reduced-motion preferences, and falls back to a 2D room when WebGL
isn't available.

**Built with:** Kiro CLI (spec-driven development, steering, custom agents with hooks, MCP),
React, TypeScript, three.js (react-three-fiber), custom GLSL shaders, GSAP, zustand, Web Audio,
Vitest and fast-check.

---

## Demo video script (target 2:45)

| Time | Picture | Voiceover |
|---|---|---|
| 0:00-0:12 | Black screen, match strike, counter 000 to 100, title rises | "It's 1 AM. You have an exam in the morning. And you've checked your phone eleven times." |
| 0:12-0:25 | Click "Enter the room", camera glides through the rainy window to the desk | "Night Shift is a study timer that you don't want to disturb, because the timer is the room." |
| 0:25-0:45 | Type a task into the grimoire, press Space, flame grows, room warms | "Write tonight's task in the grimoire. Light the candle. The wax melts as your session runs." |
| 0:45-1:10 | Switch tabs, come back: cold rush, ghost drifts in, fog thickens, counter shows 1 ghost | "Leave the tab, and something follows you back in. Every distraction is a ghost, and they stay until you finish." |
| 1:10-1:30 | (Use a short custom length) session completes: ghosts dissolve, bell, a tome slides onto the shelf | "Finish, and they're banished. Every session becomes a book on your shelf." |
| 1:30-1:45 | Moon arcs across the sky; time-lapse to dawn on hitting the goal; ledger opens | "The sky is your daily goal. Hit it, and dawn breaks." |
| 1:45-2:00 | Quick cuts: reduced-motion mode, keyboard use, mobile, 2D fallback | "It's accessible: keyboard-first, reduced-motion aware, and it works on your phone." |
| 2:00-2:40 | Screen recording: `.kiro/specs`, steering, a hook output, a fast-check counterexample, the art-director's Playwright screenshots | "I built it with Kiro. [2-3 lines from the Kiro section below.]" |
| 2:40-2:45 | Candle in close-up, title card + URL | "Night Shift. Keep the candle lit." |

Record at 1440x900 or 1920x1080, 60fps. Do one take per segment; cut together.

---

## How we used Kiro (draft; edit as the build continues)

**How the work was split.** Kiro CLI agents built the application from a spec in
`.kiro/specs/night-shift/`: the scaffold, the timer state machine and its property tests, the store,
the first 3D scene and HUD (Milestone A), the whole cinematic layer (Milestone B: flame shader, sky,
ghosts, grimoire, effects, intro, audio), a crash fix, and two rounds of polish. The initial
steering and spec drafts were written with an AI assistant (Claude Code), which also orchestrated
the Kiro runs and tested every result in a browser. At 02:41 PT on the last day the Kiro account hit
its monthly usage limit mid-polish; the remaining visual polish and the Milestone C features
(ledger, settings, cursor) were finished in Claude Code against the same spec, steering and
art-direction briefs. [Edit to match your own involvement.]

**Spec-driven development.** The spec has three parts:
- `requirements.md`: 10 requirements in EARS form (WHEN/WHILE/IF ... SHALL), from the candle timer
  to "today runs 4 AM to 4 AM so late-night sessions count toward the night they started in".
- `design.md`: the architecture, a pure timer state machine with explicit events and effects, the
  3D scene plan, the audio design, and **9 correctness properties**.
- `tasks.md`: 18 tasks in three milestones, ordered so that a working app existed first (A), then
  the cinematic layer (B), then polish (C). Kiro ticked tasks off as it finished them.
Compared to vibe coding: because the timer logic was fully specified as a state machine, the first
working version of the app came out in about 20 minutes with 98 passing tests, and the
3D layer could be rebuilt freely without touching it.

**Steering.** Four files: product (the "every spooky element is a working control" rule), tech
(hard rules like "the timer is driven by timestamps, never setInterval"), structure, and a
file-matched design system that only loads when Kiro touches UI or scene files, so the
palette, typography, motion timings and accessibility rules come with every visual change.
When a bug revealed a missing rule (see below), Kiro added that rule to steering itself so it
couldn't happen again.

**Custom agents + hooks.** Two agents in `.kiro/agents/`:
- `candlemaker` (builder). Hooks: on spawn it prints the next open tasks and git status; after every
  file write it runs the TypeScript type check; on stop it runs the full test suite.
- `art-director` (visual QA). Read-only on source, and it uses the **Playwright MCP server** to drive a
  real browser, screenshot every phase of the app (loader, room, lit candle, ghost arrival,
  mobile) and write a critique against the design system. Its critiques became the briefs for
  the builder's polish passes.

**Property-based testing (fast-check).** All 9 properties have tests running 200+ cases each.
They caught three real bugs unit tests had missed:
1. `remaining()` could exceed the session length when the clock read earlier than the session start
   (counterexample `{durationMs: 1, endsAt: 2, now: 0}`); fixed by clamping.
2. A `NaN` planned length in one session record turned into `null` in JSON, failed validation
   on reload, and **wiped the user's whole history**. Fixed with `.finite()` on every number.
3. The same failure via a `NaN` sound level in settings.

**What tests couldn't catch.** After Milestone B the app passed every test and built cleanly, but
crashed in the browser: a component used react-dom's `createPortal` inside the three.js canvas.
Manual browser testing found it; Kiro fixed it, added an error boundary that falls back to a 2D
room, and wrote a new steering rule. That gap is why the art-director agent exists.

**Giving the builder eyes.** The first polish pass changed the right numbers but the results
didn't show on screen (e.g. a "ghost" that rendered as a grey rectangle), because the builder
couldn't see its output. The fix was to give `candlemaker` the Playwright MCP server too, with a
steering-style rule: no visual item counts as done without a screenshot that shows it. The
art-director's most useful catch: the window's 2x2 grid "reads as four monitors, not a gothic
window", which led to the arched window with tracery.

[Add anything about Kiro Crew or powers if you try them.]

---

## Social Blitz post draft (must start with the hashtag)
#KiroweenHackathon26 My favorite thing about Kiro: spec first, code second. I wrote the timer for
my study app as a state machine with 9 properties, and Kiro's property-based tests caught a bug
where one bad number in localStorage would have wiped a user's whole study history. Then a
second Kiro agent drove a real browser through Playwright MCP to critique the design. [link]
