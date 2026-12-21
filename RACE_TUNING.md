# Race feel tuning (hill climbing)

The race engine decides the finishing order first (seeded, never changed by tuning) and then shapes *how* the race
looks: how bunched the finish is, how often the lead changes, how strong the jostle and random events are. Those
settings live in one block in `index.html`:

    const RACE_TUNE = { win, span, gap1, grow, gmin, wobN, evN, convStart, convEnd, wob, ev, kick, kickA, kickB };

They were tuned by measurement instead of by eye (`tools/race-tuning/`):

1. `harness.js` loads the real simulation out of `index.html`, replays races the way the app does (60 fps, same
   chase smoothing) and measures them: gap between 1st and 2nd, lead changes, overtakes per racer, how often the
   winner is leading at 60% / 80% of its run, how often the lead changes in the final stretch, and whether the
   on-screen order matches the official result.
2. `score3` turns those into one number (targets are design choices: a photo-finish gap of ~0.1–0.55 s whatever the
   field size, a few lead changes that grow slowly with the field, some late drama, Chaos/Insane clearly livelier than Normal: about 1.8x / 3.2x the amount of event action).
3. `climb.js` is the hill climber: change 1–3 settings, keep the change only if the score improves, repeat. Four
   independent runs from different starts all landed in the same area, and the result was checked on seeds the climber
   never saw (score −1144 → −244, higher is better).
4. `integrity.js` is the safety check: over many races (2–20 racers, all modes) the on-screen crossing order must equal
   the official result. Run `node tools/race-tuning/integrity.js` after any engine change.

Rules the tuning must keep: the finishing order is drawn first from the seed, so daily puzzle answers and challenge
links never change; `gmin` keeps consecutive finishers at least 0.09 s apart (closer than ~5 frames and the screen can
disagree with the result).

What changed vs. before: first and second place are now a true photo finish for any field size (was 2.7 s apart with
2 racers, 1.3 s with 3); big fields are far less frantic (20 racers: ~18 overtakes per racer instead of 44, so the
overtake blip no longer machine-guns); a challenger sometimes leads into the last stretch and is reeled in; and a rare
bug where a tight 20-racer Insane race could *show* a different winner than the result is gone (it happened in ~3% of
those races).

## Round 2 (modes, crowds, safety)
- **Modes:** each mode now has an event-size multiplier as well as its jostle and event count, and `modeK` sets how strongly
  the modes differ. The measured result is Chaos ~1.8x and Insane ~3x Normal's event energy. Lead-change *counts* differ
  only ~10–25% between modes (they are mostly driven by the pack), so the difference you see is in the boosts, slips,
  hazards and camera shake.
- **Crowds:** faces shrink as lanes get tight (never below half size), and on the oval Battle Arena the pack is spread out
  round the track so 12–20 racers stay readable on a narrow phone.
- **A found bug, fixed at the root:** a 2-racer 10-second Chaos/Insane race could show the wrong winner on screen. Event
  nudges now fade out over the last 1.2 s before each racer's own finish, so on-screen crossing order always equals the
  official result (0 mismatches in 6,000 test races). `node tools/race-tuning/integrity.js` re-checks 4,320 races.
- **Race screen:** full-screen button (where the browser supports it) and Space starts the race from the lobby.

## Up to 35 racers
`MAX_RACERS = 35` (was 20). For big packs: faces shrink as lanes tighten, neighbouring lanes are staggered into three columns
(fading out near the line so a photo finish is still read straight off the screen), and the oval arena uses three rings. The
race time-out now follows the last scheduled finish, because 35 finishers need more room than the old fixed 1.15x. Checked:
0 on-screen order mismatches in 5,040 races (up to 35 racers, all modes), plus the roster, wheel, finish screen and all 11
themes at 35 racers on a 360px phone.

## Constant motion (no stop-go)
Andrew's feedback: racers stopped, went, stopped, went. Measured with `node tools/race-tuning/stall.js` (how often a racer
is effectively standing still), found three causes, fixed all of them:
1. **Frozen before the line.** A hard cap parked every racer at 96.5% for about half a second before its finish. Removed.
2. **Slow start.** The pack eased in from a standstill, so racers sat at the line after "GO". The pack now leaves at a steady speed.
3. **Bumps that bounce back.** Boosts and slips were short bumps that returned to zero, and the engine never moves a racer
   backward, so the return froze them. Events are now longer swells (`evDur`) that can never take away more than `slow` of a
   racer's cruising speed, and the jostle is capped the same way (`wslow`).
Result in the simulation: racers stand still ~5–8% of the time and stop about once each per race before; now ~0%
(0 to 0.03 stops per racer). In the real app, 0 backward moves and 0% standing still in sampled frames. The finishing
order is unchanged and 0 on-screen order mismatches in 5,040 races.
