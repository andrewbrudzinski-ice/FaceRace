# Your own FaceRace counter (Google Apps Script) — setup, ~15 minutes

What it does: every event the site already sends to Google Analytics is also sent, anonymously, to a Google Sheet
that you own. Your owner page (`/owner.html`) reads totals from it and shows them live. Free, no server.

What is stored: event name, a few settings (theme, mode, daily puzzle source…), the US-Eastern date, and a random
anonymous visitor id. Never names, photos, or anything personal.

## 1. Create the Sheet and paste the script
1. Go to **sheets.google.com**, click **Blank spreadsheet**, and name it `FaceRace counter`.
2. In the Sheet, click **Extensions → Apps Script**. A code editor opens.
3. Delete everything in the editor, then open `collector/Code.gs` from the repo, copy all of it, and paste it in.
4. Near the top, change `CHANGE-ME-to-a-long-random-string` to your own long random string (30+ letters/numbers,
   e.g. mash the keyboard). **Remember it — this is your "Key".** Keep the quotes.
5. Press **Ctrl+S** (Cmd+S on Mac) to save. Name the project `FaceRace collector` if asked.

## 2. Deploy it
1. Click **Deploy** (top right) → **New deployment**.
2. Click the gear next to "Select type" → **Web app**.
3. Set **Execute as: Me** and **Who has access: Anyone**.
4. Click **Deploy**. Click **Authorize access**, choose your account. If you see "Google hasn't verified this app",
   click **Advanced → Go to FaceRace collector (unsafe)** → **Allow**. (It's your own script, so this is expected.)
5. Copy the **Web app URL** (ends in `/exec`).

## 3. Connect the site
Send the Web app URL to Claude (the URL is not secret; the Key is). Claude puts it in the site and publishes it.
(Do **not** send the Key — it only goes on your owner page.)

## 4. Connect the owner page
1. Open `https://faceraces.com/owner.html` on your own phone/computer (this also marks that device as "yours",
   so your own testing isn't counted; the checkbox on the page changes that).
2. Under **Your own live numbers**, paste the Web app URL and your Key, then click **Save & load**.
3. Use the site for a minute (open a daily puzzle on a device that is NOT marked as yours, or untick the box
   temporarily). Refresh the owner page — your visit should appear in "Visitors today".

## Notes
- Days roll over at midnight US Eastern, the same as the daily puzzle.
- If you ever edit the script, use **Deploy → Manage deployments → ✏️ → Version: New version → Deploy** (the URL stays the same).
- The Sheet has a 200,000-row safety cap. At your traffic that is many years; you can delete old rows any time.
- Visitors who block scripts or use strict privacy browsers won't be counted. Google Analytics remains your
  broader source; this counter is the quick, live one.
- Run `node collector/test.js` to check the script logic locally.
