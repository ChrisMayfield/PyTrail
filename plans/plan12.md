# PyTrail: plan for an account menu, your data, and Google Drive sync (2.1 and 2.2)

**Status:** approved on January 1, 2027.
Version 2.1 (commits 1 to 7) was released that day, and 2.2 is next.

## Context

PyTrail keeps everything in one browser's `localStorage`.
To switch computers, a student moves two files, from two different places in the app, and can't download any progress without giving a name and email.
Clearing the browser's data loses whatever wasn't downloaded.

The goal is to work on a school Chromebook by day and a phone in the evening, with the work backed up and no files to move.
Signing in with Google is optional, there is no backend, and PyTrail works the same without it.

- **2.1:** the account menu, the "Your data" page, one backup file for everything, a Trash, and labels that say what they do.
- **2.2:** signing in with Google, and sync.

## How it works, in four sentences

- **Signed out,** your work is in this browser, as now.
- **Signed in,** your work belongs to your Google account, and every change, including erasing, reaches all of your devices.
- **Signing out** finishes syncing, and then removes your work from this browser.
- **Backups** are always available to everyone, with no account, name, or email.

## Decisions

| Topic | Decision |
| --- | --- |
| When to sync | Automatically while signed in. After about an hour, one click resumes it. |
| Where in Drive | The hidden app folder. `drive.appdata` is the only permission needed, since Drive also returns the name, email, and picture with it. |
| Erasing | Travels to all devices. Deleted IDE files and workspaces go to a Trash, which syncs too. |
| Renames | No log, and no ids for files. Workspaces have ids, and a renamed file is recognized by its contents. |
| Conflicts | Levels are merged without asking. If an IDE file changed on two devices, keep both versions and say so. |
| UI | An account button in the upper right of every page, with one menu. "Your data" replaces the Progress dialog. |
| Name and email | Typed by the student, and optional, signed in or not. The email is the one that the course uses. |
| Google account | Used to sync, and saved apart from the course email. The autograder shows it, but doesn't flag it. |
| Changing accounts | Sign out, and then sign in with the other one. Each account has its own work. |
| Counting | GoatCounter events without dates in their names, since its dashboard has a date range. |
| Backend | Not now. The sign-in code is in one place, so a small one can be added later. |

## Limits to know about

- **One click per visit** to resume syncing, unless the test in 2.2 finds a way around it.
- **K-12 school accounts:** Google blocks unapproved third-party apps for users under 18 until the school's admin allows them.
  So backups stay easy to use, and `docs/sync.md` tells admins what to approve.
- **Leaving quickly:** closing the browser seconds after a change may stop the upload.
  The work is safe there, and syncs the next time PyTrail is open in that browser.
- **Loading a page still needs the internet,** as now.
  An open page keeps working offline, and syncs later.
- **The progress file still isn't proof.**
  A student who reads `app.js` can forge a file, including its Google account.

---

## Version 2.1

### The account menu

A round button at the right end of both headers: a person icon when signed out, and the Google picture (or an initial) when signed in.
Its menu has:

- the account's name and email, and the sync status (2.2), or "Sign in with Google"
- **Your data**
- **Dark mode** or **Light mode**
- **What's new**
- **Sign out** (2.2)

It replaces the Progress and theme buttons, which leaves more room on a phone.
Levels, Toolbox, and IDE stay in the header, and so does the IDE's Help.
On a phone, the IDE's ☰ menu keeps only Files, Globals, and Help.
Move `openMenu()` from `ide.js` to `common.js`, for both pages.

### The "Your data" page

A new route, `#/data`, in `route()` in `app/app.js`.
It replaces the Progress dialog:

1. **Your work:** solved, Show me, hints, attempts, active time, and days worked (from `statsHtml()`); saved answers; labs started, workspaces, files, and lines of code; and the space used.
   A list, closed at first, says exactly what PyTrail saves and where.
2. **Submit to a course:** name, email, and **Download progress file** (`pytrail.json`, for Gradescope).
3. **Back up or move:** **Download backup** and **Upload**.
4. **Start over:** **Erase level progress…** and **Erase IDE files…**, with the typed confirmation in `confirmErase()`.
   Erasing IDE files is permanent, and empties the Trash.

From the IDE, the menu's link saves first, and opens the page in the same tab.

### Name, email, and grading

- Nothing requires a name or email.
  Without them, the progress file downloads with a note that the instructor can't tell whose it is.
  The autograder already reports that.
- Replace the wording about JMU and CS 149 with wording for any school (Ex: "Use the email address that your course uses").
- The one-time message after 3 finished levels stays, but offers a backup, or in 2.2, signing in.
- **Upload accepts any file that wasn't edited.**
  Today, a file with a different email is refused.
  Instead, say whose it is and ask first.
  Its levels keep their `load` mark, so the autograder still reports where they came from.
- **Course email and Google account (2.2):** most students will sign in with a personal Google account, and submit with a school email, so the progress file has both.
  - Signing in doesn't change the course email, or fill it in.
    Otherwise, a student who didn't notice would submit a Gmail address, and correcting it would still leave levels that were finished under another email.
    The name is filled in from Google only if it's blank.
  - The progress file has the account's address as `student.google`, and the Your data page says so next to **Download progress**.
- **Autograder:** show the file's email next to the submitter's, and in 2.2, the Google account.
  The email checks stay strict, and are only about the course email: it's missing, it isn't the submitter's, or levels were finished or uploaded under another one.
  Never flag the Google account, since the autograder can't tell whose it is.
  Points don't change.
- The autograder sees one submission at a time, so it can't notice two students with the same account.
  New `grader/compare.py`, for instructors: given a folder of downloaded submissions, it lists what appears under more than one student:
  - the same course email, or in 2.2, the same Google account
  - the same `install`, in the file or its `loads`.
    This matters more now that an email is optional.
  - at least 5 levels finished at exactly the same second, which shows copied progress even if the name, email, and `install` were changed

  These are reasons to look closer, not proof.

### `install`

It's a random id for the browser, with nothing about the device.
`loads` uses it to say which browser a level was loaded from.
The autograder has nothing to compare it with, since it sees one submission, but `compare.py` uses it.

- Keep one `install` in the progress file: the browser that made the file.
  `loads` stays as it is, and already names the browsers that levels were uploaded from.
  Synced levels don't add to it.
  A list of synced browsers isn't needed, since `compare.py` finds copied progress by its times.
- Signing out makes a new one, and so does erasing progress, as now.
  So students who only share a computer don't look connected, and the same `install` in two files means that the same saved progress was submitted twice.
- Name changes aren't tracked, and needn't be.

### One backup file

- `pytrail-backup.zip` has `pytrail.json` at the top, as `exportData()` makes it now, and a folder for each workspace.
- **Upload** accepts that, an old `pytrail-ide.zip`, the zip of one workspace, or a `pytrail.json` (including those from 1.5.1).
- Check everything first (`checkFile()`, the size, and the questions), so that a refused or canceled upload changes nothing.
- In a zip, `pytrail.json` is progress only if it's at the top, and has `app: "pytrail"` and `levels`.

### Trash

Sync makes a mistake travel too, so deleting should be possible to undo.
Keep it small:

- It's a workspace with the fixed id `trash`, at the bottom of the workspace menu, and only if it has files.
- Deleting `trip.py` from Week 5 moves it there as `Week 5/trip.py`.
  A deleted workspace is one item, so that it can be restored in one step.
  A newer deleted item replaces an older one with the same name.
- A file there has **Restore** and **Delete forever**, and the menu has **Empty trash…**.
  Files there are read-only and can't be run.
- Restoring makes the workspace again if it's gone.
  If the name is taken, the restored file is `trip_copy.py`.
- If there isn't room for new work, the oldest files in the Trash are deleted first.
- Leave it out of backups.
  No versions, and no dates.

### Labels

- Workspace menu: "Rename workspace…", "Download workspace (.zip)", "Delete workspace…".
- File menu: "Rename file…", "Delete file…".
  Since deleting can be undone, drop "This can't be undone" there.
- "Download" and "Upload" everywhere, never "Load".

### Saving in the browser

- Now, the IDE and Write levels save half a second after typing stops, other levels at once, and the clock every 10 seconds.
  This is a good amount, so keep it: the sample file with 150 levels is only about 57 KB, and saving is local.
- Small fixes: one-box Predict levels save on every key, so give them the same half second.
  And an IDE file isn't saved while someone types without stopping, so save at least every 5 seconds.
- Syncing has its own, slower schedule.
  The clock and a moved cursor don't count as changes to sync.

### Code

- New `app/storage.js`, loaded by both pages: move `makeZip()`, `readZip()`, `backupFolders()`, `mergeBackup()`, and the parsing half of `uploadBackup()` out of `ide.js`, to work on saved workspaces instead of the open editor.
  Add it to `STAMPED` in `build.py`.
- An open IDE tab updates itself through its `storage` event.
  That handler ignores removals, so to erase, write a list with one new workspace.
- **Fix first:** `app.js` has no `storage` handler, so two tabs with levels overwrite each other.
  Add one, using `mergeProgress()` below.

### Counting

GoatCounter already counts visits, but it forgets each visitor after 8 hours, so a student who comes back on 20 days is 20 visits.
Add only two events, sent from `common.js` with `goatcounter.count({ path, event: true })`:

- `browser-active`, once per browser in each calendar month, which estimates how many people use PyTrail.
  To read it, set the dashboard to one month, since a range of two months counts the same browser twice.
- `account-new` (2.2), when a sign-in finds no PyTrail files in the account's Drive, and makes them.
  So it's sent once per account, not per sign-in.

PyTrail decides when to send `browser-active`, not GoatCounter: when a page opens, it compares the current month with `pytrail-month` in `localStorage`.
If they differ, it sends the event and saves the new month.

**Check first:** GoatCounter recognizes a visitor by IP address and browser version, so a class of identical Chromebooks on one school network may look like one visitor, and be counted once.
Its `data-goatcounter-no-session` attribute turns that off for an event on an HTML element.
Find out whether `count()` can do the same, and if not, use an element with that attribute.

`pytrail-month` saves only the month, and no ids are sent.
Signing out and erasing keep it, so that they don't count a browser again.
Don't track levels, hints, or results: PyTrail says that progress is shared only if the student submits it.

---

## Version 2.2: sign in and sync

### Step 1: set up Google, and test the sign-in

**Chris does this part** (I'll write exact steps):

1. Make a Google Cloud project with a personal account, so it doesn't depend on JMU's settings.
   Turn on the Drive API.
2. Set the consent screen to External and In production, with only the `drive.appdata` scope.
3. Make a Web client ID for `https://pytrail.org` only.
   Make another in a separate project for `http://localhost:8000`, as Google's policy asks.
4. Verify pytrail.org in Google Search Console, and submit the name and logo for brand verification, with a link to the new privacy page.

**Then a small test page**, not published, answers these before the rest is built:

- Can a browser get a renewable sign-in using an authorization code with PKCE and no secret?
  Google recommends PKCE for browser apps, but describes the exchange only with a backend.
  If it works, no click is needed.
- If not, does renewing with `prompt: ""` and a `login_hint` only flash a window, on a Chromebook, Android, and iPhone?
- Does `about.get` return `displayName`, `emailAddress`, `photoLink`, and `permissionId` with only this scope, as documented?

### Forks

A client ID is public and isn't a secret.
It works only from the addresses on its list, so a fork that leaves mine in gets an error from Google, and can't reach my users' data.
Hide sign-in if the site's address has no client ID.
`development.md` tells people to make their own, next to the line about GoatCounter.

### Signing in and out

- **Signing in** with no work in this browser: get the account's work.
- **Signing in** with work here: ask.
  "Add the work in this browser to your account?" has **Add**, **Erase it from this browser**, and **Cancel**, with the number of finished levels and workspaces on each side.
  This protects people on a shared computer.
- **The account** is saved by its `permissionId`.
  If a renewal comes back with another account, change nothing, and offer to sign out first.
- **Signing out** syncs, and then removes the progress, the IDE's files, and the account from this browser.
  The theme, layout, and `pytrail-month` stay.
  If it can't sync, say what would be lost, and offer **Sign in to finish syncing**, **Download backup**, or **Sign out anyway**.
- Mention that on a shared computer, they should sign out of Google too.
- Don't call Google's `revoke()`, which would end access on every device.

### What is synced

Two files in the app folder, each with a `format`.
If it's newer than the page understands, stop syncing and ask the student to reload.

| File | Has | Doesn't have |
| --- | --- | --- |
| `progress.json` | the saved `state`: levels, answers, days, name, email and its history, `loads`, and when it was last erased | `install` |
| `ide.json` | each workspace's id, name, lab, and files, including the Trash | open tabs, cursors, shell history, panes |

### When to sync

- **Levels pages sync `progress.json`, and the IDE syncs `ide.json`.**
  The only exceptions are signing in, signing out, and **Sync now**, which do both.
  Otherwise, IDE files from before the sign-in wouldn't be backed up until the IDE was opened again.
- **Check Drive** when a page opens, becomes visible, or is back online, and before every upload.
  No regular polling.
- **Upload** 5 seconds after a level is finished, 20 seconds after other changes stop (at most 60 after the first), and when the page is hidden.
- After an error, wait longer before each new try.
  A failed sync never blocks work.
- In the IDE, wait until no program is running or paused.
- A Web Lock keeps two tabs from syncing the same file at once.

The account button shows the status: nothing when synced, and a small mark with a tooltip when offline or when a click is needed.
In that case, the first item in the menu is **Resume syncing**.
Also show one line under the header at the start of a visit, with the same button, until it's clicked or closed.

### Merging progress

`mergeProgress(mine, theirs)` gives the same result in either order, and when repeated:

- **Each level:** solved beats shown, which beats unfinished.
  Then the earlier finish wins, or for unfinished levels, more tries.
  Keep the winner's record whole, so that its time, pastes, and attempts agree for the autograder.
  `tries` and `active_ms` are the larger of the two.
- **The answer on the screen:** the most recently edited, whichever record won.
  This needs a new `draft_at`, set wherever `r.draft` is set or cleared.
- **Days, `loads`, and `emails`:** combined, with each record's `load` index corrected.
- **Name, email, and current level:** the most recent.
  `setStudent()` also updates `at` when it replaces a half-typed email.
- **Erasing:** `erased` has the time.
  If the other side was erased more recently, drop levels not touched since then, and the days and active time from before.
  Skip this for work being added at sign-in.
- **Total active time:** add what this browser gained since its last sync, or at sign-in, use the larger.
- Synced levels don't get a `load` mark, since they are the student's own.
- `migrate()` gets a step for the new fields, and `FORMAT` becomes 3.
  Version 2.1 adds these fields, so that two tabs can use the same function.

If the level on the screen changed on another device, redraw it only if the student hasn't typed since the page was last shown, and keep the scroll position.

### Merging IDE files

`mergeSpaces(base, mine, theirs)` compares both with the last sync.
`base` has only a hash of each file, since a second copy wouldn't fit.

- **Match workspaces** by id, then by lab, then by name, so each device's "My files" becomes one.
- **Changed on one device:** use that version, including new and deleted files.
- **Changed on both:** this browser's version keeps the name, and the other becomes `trip_copy.py`.
  Say so in a message that stays until it's closed.
  If one is blank or is a lab's unchanged starter code, use the other.
- **Deleted on one, edited on the other:** keep the edited file.
- **Renamed on one, edited on the other:** if one name is gone since the last sync, and exactly one new name has the same hash, it's a rename, so the edit goes in the file with the new name.
  If that isn't clear (Ex: it was renamed and edited before syncing), keep both files.
- **No ids for files:** programs, imports, labs, and zip files all know a file only by its name, so the merge would have to match names anyway.
- **At sign-in** (no base): nothing is deleted.
- If the result is larger than `MAX_SAVED` after emptying the Trash, change nothing, and say why.

**Two devices uploading at the same moment:** Drive's documentation has no "only if unchanged" upload.
So each file has a counter for each browser, `seen: { install: n }`.
If a browser's last upload isn't there, it merges without a base, which keeps both versions and deletes nothing.
If two files with the same name were made at once, merge them and delete the newer.

**If the files in Drive are gone,** because the student removed PyTrail's data in Drive's settings, don't upload again without asking.
Offer to save the work in Drive again, or to sign out.

### Code

- New `app/sync.js`, loaded by both pages: first the merge functions, with no page code, so that Node can test them; then sign-in, Drive requests with `fetch`, and the schedule.
- Load Google's script only when the account menu or Your data is opened, or someone is signed in.
- `pytrail-sync` in `localStorage` has the account, file ids, versions, hashes, and the token with its expiration, so that both pages can use it.
  The token can reach only PyTrail's own folder.
- Get the token only through `getToken()`, so that PKCE or a backend changes one function.
- New `app/privacy.html`, linked from the start page, which Google requires, and from Your data.
  It also has the terms of use (`privacy.html#terms`), because Google's pages disagree about whether they are required.
  Add it to `PAGES` in `build.py`.

---

## Later, if needed

These are in [TODO.md](../TODO.md):

- **A small backend for renewing sign-ins.**
  It would exchange the sign-in for a token using the client secret, and keep the renewable part in an encrypted cookie, so it needs no database and never sees any work.
  Decide after a semester with one click per visit.
  Forks without one would keep the click.
- **Loading offline,** with a service worker, and CodeMirror, Skulpt, and the fonts on pytrail.org.
  This goes with the "Host everything" idea.

## Commits

Each is reviewed before it is made, with its docs and a short changelog line.

1. **2.1:** merge progress between two tabs (`mergeProgress()`, `FORMAT` 3), and the small fixes to saving
2. Move the zip code to `storage.js`, with no change for students
3. The account menu and the Your data page, replacing Progress
4. The backup file, and uploading any unedited file
5. Trash, and the new labels
6. The autograder's changes, and `compare.py`
7. Counting, and the privacy page
8. **2.2:** `mergeSpaces()` and its tests
9. Signing in and out, and Drive requests
10. Automatic syncing, and the status

Push 2.2 only after the test with two real devices.
Version 2.1 can ship alone if that isn't done before the semester starts.

**Docs:** new `docs/sync.md` (how it works, limits, and setup for admins and forks), plus `design.md`, `ide.md`, `internals.md`, `development.md`, `grading.md` (its instructions for students change, and teachers need the new autograder), `README.md`, and `docs/README.md`.
Update the two messages in `grader/test_pytrail.py` that say "with Progress, then Download progress file".

## Verification

- **Merging, in Node:** new `tests/test_sync.py` and `check_sync.js`.
  With random states, either order gives the same progress, repeating changes nothing, no finished level is lost, and erased levels don't come back.
  For files, a table of every case: changed, deleted, renamed (also with two identical files), or in the Trash, on one side or both, at sign-in, and after a lost upload.
- **Autograder:** in `test_grader.py`, a school email with a different Google account, and progress from two browsers, report nothing unusual.
  Someone else's file still does.
  Test `compare.py` with a few sample files, including a copy with its name, email, and `install` changed.
- **`check_browser.mjs` and `check_ide.mjs`:** the account menu on both pages and on a phone, a backup's round trip with no name or email, all the older kinds of files, a canceled upload that changes nothing, erasing with an IDE tab open, two tabs, and deleting and restoring from the Trash.
- **Sync, in the same checks:** replace Google's library and `fetch` with a small fake Drive, and switch `localStorage` between two "devices".
  Cover an expired token, offline, a newer format, missing files, another account, signing out with unsynced work, erasing on one device, and a change that arrives while a program runs.
- **All checks:** `python build.py`, `pytest`, `ruff check .`, and both browser checks.
  Add the new colors to `test_contrast.py`.
- **By hand, with real Google accounts:** a laptop and a phone signed in together.
  Do levels on each, edit a lab on both while one is offline, wait over an hour and resume, erase, and sign out.
  Switch between two accounts, as a teacher would.
  Repeat on an iPhone, a Chromebook, and a school account if possible.
