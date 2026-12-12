# FaceRace — Google Analytics events

Property: `G-1B5D1PR3MD`. Event parameters only appear in reports once registered as
**custom dimensions** (GA4 → Admin → Custom definitions). Recommended: `theme`, `mode`,
`view`, `award`, `progress_pct`, `demo`, `from`, `method`, `rounds`, `round`, `of`, `n`, `won`, `streak`, `source`. Mark `first_race_finished`,
`challenge_accepted` and `app_installed` as **key events**.

**User properties** (set on every visit): `app_mode` (browser/installed), `visit_bucket`
(first / 2-3 / 4+), `races_bucket` (0 / 1-4 / 5-19 / 20+).

| Stage | Events |
|---|---|
| Arrival | `challenge_landing`, `demo_race`, `tab_view`, `help_open` |
| Setup | `racer_added`, `racer_edited`, `photo_added`, `first_photo`, `preset_saved`, `preset_loaded` |
| Racing | `race_lobby_open`, `theme_selected`, `mode_selected`, `race_start`, `first_race_started`, `race_abandoned`, `race_finish`, `first_race_finished`, `rematch`, `same_race` |
| Fun layer | `prediction_made`, `prediction_result`, `award_shown` |
| Daily puzzle | `daily_prompt_shown`, `daily_prompt_click`, `daily_open` (source: card / post_race_prompt / after_reveal), `daily_guess` (n, greens), `daily_complete` (won, guesses, streak), `daily_reveal_watch`, `daily_share` |
| Tournament | `tournament_start` (rounds, racers), `tournament_round_finished` (round, of), `tournament_complete`, `tournament_quit` |
| Sharing / growth | `challenge_share`, `challenge_accepted`, `share_result`, `share_clip`, `install_click`, `app_installed` |
| Other tools | `picker_spin`, `picker_result`, `number_generated` |
| Contact / settings | `contact_open`, `contact_send`, `appearance_toggle`, `duration_changed` |

Key funnels: `demo_race` → `racer_added` → `first_race_finished` → `challenge_share`;
and `challenge_landing` → `challenge_accepted` → `race_finish`.

## Debugging
Open `https://faceraces.com/?debug=1` on any device, then watch **Admin → DebugView** in GA4: every event
appears live with all its parameters. A toast confirms debug mode is on. It stays on for that browser until
you open `?debug=0`. Normal visitors are never in debug mode.

## Owner page
`https://faceraces.com/owner.html` — unlisted, `noindex`, not linked from the site. Shows today's puzzle number,
the live build, your debug-mode state, shortcuts (GA, Looker Studio, debug on/off) and your Looker Studio
dashboard (paste the report link once; it is stored only in that browser). The numbers are protected by Google
sharing settings, not by the page, so keep the Looker report shared with your own account only.

## Your own counter
`collector/Code.gs` + `COLLECTOR_SETUP.md`: a free Google Apps Script that stores every event in a Google Sheet you own,
and feeds the "Your own live numbers" panel on `owner.html` (live, US-Eastern days, daily-puzzle funnel, win rate, etc.).
The site sends to it only when `COLLECTOR_URL` in `index.html` is set; devices marked as yours (set on the owner page) are skipped.
