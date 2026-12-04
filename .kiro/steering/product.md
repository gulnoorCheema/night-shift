---
inclusion: always
---

# Product: Night Shift

> A haunted study room that keeps you focused. **Keep the candle lit.**

Category: **Costume Contest** (Kiroween 2026), entered as a student project.

## The problem
Students lose their late-night study sessions to tab-switching. Generic Pomodoro timers are easy to
ignore: a number counting down in a corner has no emotional weight. Night Shift turns a focus
session into a place you don't want to disturb.

## Who it's for
Students studying at night: exam prep, problem sets, essays. Secondary: anyone doing deep work.

## The core idea: every spooky element is a working control
This is the rule that makes the costume "make sense". Never add decoration that has no job.

| In the room            | What it means / does                                                        |
|------------------------|-----------------------------------------------------------------------------|
| **The candle**         | The focus timer. Wax height = time remaining. Click it to light (start) / pinch (pause). |
| **The flame**          | Session state. Steady while focused, gutters when paused, snuffed on break (smoke rises). |
| **Ghosts**             | Distractions. Leave the tab during focus and a ghost has drifted in when you return. |
| **Fog**                | Accumulated distraction this session; it thickens per ghost.               |
| **Finishing a session**| Banishes the ghosts in a burst of light.                                   |
| **The window sky**     | Today's goal. The moon arcs across the night as sessions complete; hit the goal and dawn breaks. |
| **The open grimoire**  | Tonight's task ("What are you studying?"), written in the book on the desk. |
| **The bookshelf**      | History. Each completed session becomes a tome; hover/focus shows task + minutes. |
| **The ledger**         | Stats: nights survived (streak), focused minutes this week, ghosts per session. |
| **Sound**              | Generated live: rain, wind, candle crackle; a bell when a session ends.     |

## Experience flow
1. **Loader**: a match strikes; a big counter runs 000 to 100 while assets load.
2. **Title**: "NIGHT SHIFT" letters rise from the dark; button "Enter the room" (this click also
   unlocks audio).
3. **Arrival**: the camera glides from outside the rain-streaked window into the room and settles on
   the desk.
4. **Ritual**: write tonight's task in the grimoire, choose length (25 / 50 / custom), light the candle.
5. **Focus**: minimal overlay, big editorial numerals; the room does the talking.
6. **Break**: candle snuffed, cooler light, 5 or 10 minute break, then relight.
7. **Dawn**: on reaching the daily goal, sunrise floods the room, then the ledger summarizes the night.

## Product principles
- **Function first, costume second.** The time remaining must always be readable in under a second.
- **Calm, not cheesy.** Cinematic, moody, editorial. No cartoon pumpkins, no jump scares, no gore.
- **Private by default.** No accounts, no backend. Everything is stored in `localStorage`.
- **Fast and kind.** Runs at 60fps on a recent laptop, degrades gracefully, respects reduced motion.

## Out of scope
Accounts, sync, multiplayer, mobile native apps, calendar integrations, task lists beyond one task.
