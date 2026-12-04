# How Kiro was used (running log)

Fill this in AS YOU GO; it becomes the Devpost write-up. Keep entries short and true.
Note what worked, what surprised you, and what you changed.

## Setup
- Kiro CLI version: 3.8.2
- Planning help: the initial steering and spec drafts were written with an AI assistant
  (Claude Code), then reviewed and run through Kiro. _(Edit this to match what actually happened.)_

## Spec-driven development
- How the spec was structured:
- Where Kiro followed the spec well:
- Where the spec had to change (and why):
- Spec vs. vibe coding, in my experience:

## Steering
- Which steering file made the biggest difference, and the example:

## Custom agents and hooks
- candlemaker: what the hooks caught (paste a real typecheck/test failure the hook surfaced):
- art-director (Playwright MCP): most useful critique point it produced:

## Property-based testing
- Which property caught a real bug? Paste the shrunk counterexample:

## Kiro Crew / powers / other
-

## Timeline
| Time (PT) | What happened |
|---|---|
| 01:15 | Picked Costume Contest, wrote steering + spec |
| 01:30 | Kiro (candlemaker) built Milestone A: scaffold, timer state machine, PBT, store, basic scene + HUD |
| 02:05 | Kiro built Milestone B: flame shader, sky, ghosts, grimoire/shelf, effects, intro, audio |
| 02:10 | Manual browser test found a createPortal-in-Canvas crash; Kiro fixed it and added a steering rule |
| 02:20 | art-director agent (Playwright MCP) reviewed the app -> docs/art-direction/review-1.md |
| 02:30 | Kiro applied polish brief 1 |
| 02:40 | Gave candlemaker Playwright MCP + a screenshot-verification rule for visual work |
| 02:41 | **Kiro hit the account's monthly usage limit** mid-way through polish brief 2 (see docs/kiro-logs/polish-2.log) |
| 02:45 onward | Remaining polish implemented with Claude Code against the same spec, steering and briefs |
