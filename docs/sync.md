# PyTrail: signing in and syncing

How signing in with Google works, what it can't do, and how to set it up for a school or a fork.
Signing in is optional, and PyTrail has no server of its own: each student's work goes directly between the browser and the student's Google Drive.

## How it works for students

- **Sign in with Google** is in the account menu and on the Your data page.
  The menu's item opens that page, so that students read what signing in does before Google's window opens.
- **If the browser already has work,** PyTrail asks whether to add it to the account or erase it from the browser, and shows how much work is in each place.
  This protects students who share a computer.
  Erasing asks again first.
- **Syncing happens by itself:** it gets the work from Google Drive, merges it with the work in the browser, and saves the result in both places.
  PyTrail syncs when a page opens, when the student leaves it or comes back to it, when the browser is online again, 5 seconds after finishing a level, and 20 seconds after other changes stop (or after a minute if they don't).
  The levels pages sync the progress, and the IDE syncs its files.
  **Sync now**, on the Your data page, syncs both.
- **If a click is needed,** because access has ended, a line under the header at the start of a visit has a **Resume syncing** button.
  Closing the line leaves a gold mark on the account button, and the same choice in its menu.
  If access ends in the middle of a visit, only the mark appears, so that nothing moves while the student is working.
- **If something else is wrong,** such as being offline, only the mark appears, and the Your data page says why.
  PyTrail tries again by itself, after 30 seconds at first, and then less often.
- **Work in progress isn't disturbed:** the IDE's files don't change while a program is running, and an answer that the student is typing isn't replaced by one from another device.
- **Levels are merged without asking.**
  If a file in the IDE changed on two devices, both versions are kept, and a message names the copy.
- **Only saved files are synced.**
  Unsaved text, open tabs, shell commands, and the layout stay in the browser.
- **Sign out** syncs, and then erases the work from this browser, but keeps the theme and the layout.
  If syncing fails, it says what would be lost, and asks.
- **Disconnect from Google** syncs, and then keeps the work only in this browser.
  It can also delete the copy in Google Drive, which ends PyTrail's access on every device.
  Connecting to the same account again continues from the last sync.
- **Erasing** while signed in reaches every device.
  While signed out or disconnected, it affects only this browser.
- **The email for a course** is separate from the Google account, since many students sign in with a personal one.
  The progress file has both (see [grading.md](grading.md#the-progress-file)).

## Limits

- **Access lasts about an hour.**
  After that, resuming takes one click, and opens Google's window, which closes by itself after about a second.
  Renewing without a click would need a server.
- **Leaving quickly:** closing the browser seconds after a change may stop the upload.
  The work is safe in that browser, and syncs the next time PyTrail is open there.
- **Pop-up windows** have to be allowed for PyTrail, if the browser blocks the one that opens after a click.
- **Another person with the same Google account** has the same work.

## For schools

Google may block PyTrail for school accounts, especially for students under 18, until an administrator allows it.
An administrator can allow it in the Google Admin console, under the settings for third-party apps that use Google's data.
PyTrail asks for only one permission, `https://www.googleapis.com/auth/drive.appdata`, which gives access to a hidden folder for PyTrail's own data, and to no other files.
Students who can't sign in can still use everything else, and move their work with backups.

## For forks

Sign-in works only from the addresses on a client ID's list, so a fork needs its own.
Without one, PyTrail hides everything about signing in.

1. In the [Google Cloud console](https://console.cloud.google.com/), make a project, and turn on the Google Drive API.
2. Set up the consent screen, with the audience External, and only the scope `drive.appdata`.
3. Make an OAuth client ID for a web application, with your site's address as an authorized JavaScript origin (Ex: `https://example.org`, with no slash at the end).
4. Put the address and the client ID in `CLIENTS`, at the top of `app/google.js`.
   A client ID is public, but never put a client secret there.
5. Change `privacy.html` to match what your version does.

To try it on your own computer, make a second client ID for the local address, such as `http://127.0.0.1:5500` for Live Server.
The hidden folder belongs to the project, and not to the client ID, so test with a different Google account from the one you use on the real site.

## How the code works

`google.js` has the account, the access token, requests to Drive, `sync()`, and when to sync (`start()` and `changed()`).
What is in the files is up to each page: `PROGRESS` and `IDE_FILES` in `app.js`, which also signs in and out on the Your data page, and another `IDE_FILES` in `ide.js`, which shows the changes.
`drawSync()` in `common.js` shows the status on both pages.

- **Two files** are in the hidden folder: `progress.json`, which is the saved progress without `install` and `account`, and `ide.json`, which has the IDE's workspaces and Trash.
  Each has a `format`, and if it's newer than the page understands, nothing is changed.
- **`pytrail-sync`** in `localStorage` has the `account`, whether it's `connected`, a random id for this browser (`device`), the `token` and when it `expires`, when the last sync was (`synced`), whether the account still has to be counted (`isNew`), the `copies` of files that the student hasn't been told about yet, and for each file, its id and version in Drive, a hash of what was uploaded, the `base` for the next merge, and `seen` and `next` (see below).
- **Syncing a file** downloads it only if its version changed, merges it (see [internals.md](internals.md#inside-the-app)), and uploads the result only if that's different.
  The downloaded copy is the base from then on, even if the upload fails.
- **Two devices at the same moment:** Drive can't refuse an upload because the file just changed.
  So `seen` in each file counts the uploads from each browser.
  If a browser's last upload is missing, it merges without a base, which keeps both versions and deletes nothing.
  If a file has one upload more than the browser knows about, that upload worked, but its answer was lost, so the base is `next`, which was saved before the upload.
- **The same file twice,** made by two devices at once, is merged into the older one, and the newer one is deleted.
- **If the files are gone from Drive,** PyTrail asks before uploading them again, since the student may have deleted them on purpose.
- **Whose progress it is** is also saved as `account` in the progress, which tells other browser tabs that someone signed in or out (see [internals.md](internals.md#inside-the-app)).
  Signing in changes `erased` at the same time, so that erasing a browser before signing in never erases the account.
- **Signing out in another tab** while a sync waits for Drive stops the sync, so that it doesn't bring the work back.
- **After a change,** `save()` in each page calls `noteChange()`, which ignores active time, since it changes every second.
  It's uploaded along with the next change, or when the student leaves the page.
- **Access** comes only from `askGoogle()`, which has to run right after a click, or the browser blocks Google's window.

`tests/check_google.mjs` tests all of this with a stand-in for Google, and two devices that take turns in one browser.
