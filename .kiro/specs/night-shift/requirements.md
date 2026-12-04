# Requirements: Night Shift

Notation: EARS (WHEN / WHILE / IF ... THE SYSTEM SHALL ...). "Focus" = a running focus session.

## R1. Loading and arrival
**User story:** As a student, I want an atmospheric but quick entrance, so that I'm drawn in
without waiting.

1. WHEN the app starts THE SYSTEM SHALL show a loader with a 000-100 counter reflecting real
   asset/scene loading progress.
2. WHEN loading completes THE SYSTEM SHALL reveal the title "NIGHT SHIFT" and an "Enter the room" button.
3. WHEN the user activates "Enter the room" THE SYSTEM SHALL initialize audio and play the camera
   arrival from the window to the desk in about 4 seconds.
4. WHERE the user prefers reduced motion THE SYSTEM SHALL replace the camera arrival with a crossfade
   of 1 second or less.
5. WHEN the user has entered the room before (stored flag) THE SYSTEM SHALL offer "Skip intro" and
   SHALL skip the intro automatically on later visits within the same day.
6. IF WebGL is unavailable THEN THE SYSTEM SHALL render the 2D fallback room with every control in R2-R7.

## R2. The candle timer
**User story:** As a student, I want the candle to be my timer, so that time feels tangible.

1. THE SYSTEM SHALL offer focus lengths of 25 and 50 minutes and a custom length of 5-120 minutes.
2. WHEN the user lights the candle (click/tap the candle, the primary button, or Space)
   THE SYSTEM SHALL start a focus session of the chosen length.
3. WHILE focus is running THE SYSTEM SHALL scale the visible wax height linearly with remaining time
   and show remaining time as MM:SS numerals.
4. WHEN the user pauses THE SYSTEM SHALL freeze remaining time, make the flame gutter, and show "Paused".
5. WHEN the user resumes THE SYSTEM SHALL continue from exactly the remaining time at pause.
6. THE SYSTEM SHALL compute remaining time from timestamps so that it stays correct when the tab is
   in the background or the device sleeps.
7. WHEN remaining time reaches zero THE SYSTEM SHALL complete the session (R5) even if the tab was hidden.
8. WHEN the user abandons a session (Esc twice or "Snuff out") THE SYSTEM SHALL end it without
   recording a completed session and SHALL record it as abandoned.

## R3. Ghosts (distractions)
**User story:** As a student, I want leaving the tab to have visible consequences, so that I think
twice before switching.

1. WHILE focus is running, WHEN the page becomes hidden and then visible again after more than
   5 seconds THE SYSTEM SHALL add one ghost to the current session.
2. WHEN a ghost is added THE SYSTEM SHALL play the ghost-arrival moment (cold rush, fog thickens,
   ghost drifts in) and announce "A ghost slipped in while you were away" via a live region.
3. THE SYSTEM SHALL show at most 7 ghost meshes; beyond that it SHALL show the count as "7+".
4. WHILE paused or on break THE SYSTEM SHALL NOT add ghosts.
5. WHEN a session completes THE SYSTEM SHALL banish all ghosts and reset fog to its base density.

## R4. Tonight's task (grimoire)
1. THE SYSTEM SHALL let the user write a task of up to 80 characters before or during a session.
2. THE SYSTEM SHALL render the task on the grimoire's open page in the 3D scene and in the HUD.
3. IF no task is entered THEN THE SYSTEM SHALL use "Untitled study".

## R5. Completion, breaks and history
1. WHEN a focus session completes THE SYSTEM SHALL record {task, plannedMinutes, focusedMinutes,
   ghosts, startedAt, endedAt}, play the completion moment and the bell, and add a tome to the shelf.
2. WHEN a focus session completes THE SYSTEM SHALL offer a break (5 minutes, or 10 minutes after
   every 4th session) with the candle snuffed and smoke rising.
3. WHEN a break ends THE SYSTEM SHALL play a soft chime and offer to relight the candle.
4. WHEN the user hovers or focuses a tome THE SYSTEM SHALL show its task, minutes, ghosts and time.
5. THE SYSTEM SHALL keep at most the 60 most recent tomes on the shelf (history keeps all).

## R6. The night sky (daily goal)
1. THE SYSTEM SHALL let the user set a daily goal of 1-12 sessions (default 4).
2. THE SYSTEM SHALL position the moon along its arc proportionally to completed sessions today / goal.
3. WHEN today's completed sessions reach the goal THE SYSTEM SHALL play the dawn moment and open the ledger.
4. THE SYSTEM SHALL show the goal as moon-phase dots in the HUD (new moon = not done, full = done).
5. "Today" SHALL run from 4:00 AM local time to 3:59 AM the next day, so late-night sessions
   count toward the night they started in.

## R7. Ledger (stats)
1. THE SYSTEM SHALL show: nights survived (streak of consecutive "days" with >= 1 completed
   session), focused minutes per day for the last 7 days, sessions today, average ghosts per session.
2. THE SYSTEM SHALL let the user export history as JSON and clear all data (with confirmation).

## R8. Sound
1. THE SYSTEM SHALL generate rain, wind and candle crackle with Web Audio, with a master mute
   (M key) and individual levels.
2. THE SYSTEM SHALL play a bell on completion and a chime at break end.
3. THE SYSTEM SHALL start muted until the first user gesture and SHALL remember the mute preference.

## R9. Persistence
1. THE SYSTEM SHALL persist settings, history and an in-progress session to localStorage under
   a versioned key.
2. WHEN the app reloads during a running session THE SYSTEM SHALL restore it with the correct
   remaining time (or complete it if it already ended).
3. IF stored data is missing or invalid THEN THE SYSTEM SHALL start fresh without crashing.

## R10. Accessibility and performance
1. THE SYSTEM SHALL meet WCAG 2.1 AA contrast for all text.
2. THE SYSTEM SHALL support full keyboard use: Space start/pause, B break, M mute, L ledger, S settings, Esc close.
3. THE SYSTEM SHALL announce session start, pause, 5 minutes left, completion and ghost arrivals via `aria-live`.
4. WHERE reduced motion is preferred THE SYSTEM SHALL disable camera motion, particles, flicker and parallax.
5. THE SYSTEM SHALL hold 60fps on a 2020+ laptop and SHALL lower quality automatically when fps drops.
6. THE SYSTEM SHALL be usable at 375px width.
