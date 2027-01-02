/* Sign in with Google, sync, sign out, and disconnect in headless Chrome, with a stand-in for Google and its Drive, so no
 * account is needed. Two devices take turns in the same browser, each with its own localStorage.
 *
 * Usage: node tests/check_google.mjs
 *
 * See chrome.mjs for what it needs. Each check prints a line, and any that fail make the exit code 1.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, sleep, startChrome } from "./chrome.mjs";

const PORT = 8151, SHOTS = process.argv[2];   // a folder for screenshots, if given
const chrome = await startChrome(PORT, 9335);
const { js, send } = chrome;
let failed = 0;

function check(what, got, wanted = true) {
  const ok = JSON.stringify(got) === JSON.stringify(wanted);
  if (!ok) failed++;
  console.log(ok ? what : `FAILED: ${what}\n  got    ${JSON.stringify(got)}\n  wanted ${JSON.stringify(wanted)}`);
}

/* ---------- the stand-in for Google ---------- */

const PEOPLE = {
  ada: { displayName: "Ada Lovelace", emailAddress: "ada@example.com", photoLink: "", permissionId: "1" },
  alan: { displayName: "Alan Turing", emailAddress: "alan@example.com", photoLink: "", permissionId: "2" },
};
let drives, nextId = 1, offline = false, failUploads = false, loseAnswers = false, requests = [];
const reset = () => { drives = { ada: new Map(), alan: new Map() }; };
reset();

// Each token is a name and a number, and expires when the test says so. The window "opens" only after a click
const LIBRARY = `window.fake = { who: "ada", problem: "", tokens: 0, asked: [] };
window.google = { accounts: { oauth2: {
  initTokenClient: options => ({ requestAccessToken: request => {
    fake.asked.push(request);
    setTimeout(() => {
      if (fake.problem) options.error_callback({ type: fake.problem });
      else options.callback({ access_token: fake.who + "-" + Date.now(), expires_in: 3599, scope: options.scope });
    }, 10);
  } }),
  revoke: (token, done) => { fake.revoked = token; done({ successful: true }); },
} } };`;
let badTokens = new Set();

function answer(request) {
  const url = new URL(request.url), { method } = request, token = (request.headers.Authorization || "").replace("Bearer ", "");
  if (method === "OPTIONS") return [204, ""];
  requests.push(`${method} ${url.pathname}`);
  if (!token || badTokens.has(token)) return [401, "{}"];
  const who = token.split("-")[0], drive = drives[who], json = value => [200, JSON.stringify(value)];
  if (url.pathname === "/drive/v3/about") return json({ user: PEOPLE[who] });
  const id = url.pathname.split("/files/")[1], file = drive.get(id);
  if (method === "GET" && !id) return json({ files: [...drive.values()].map(({ text, ...rest }) => rest) });
  if (id && !file) return [404, "{}"];
  if (method === "GET") return [200, file.text];
  if (method === "DELETE") { drive.delete(id); return [204, ""]; }
  if (failUploads) return [500, "{}"];
  const body = request.postData;
  if (method === "PATCH") Object.assign(file, { text: body, version: String(Number(file.version) + 2) });
  else {
    const [info, text] = body.split("\r\n--").slice(0, 2).map(part => part.split("\r\n\r\n")[1]);
    drive.set(`f${nextId}`, { id: `f${nextId}`, name: JSON.parse(info).name, version: "1", text });
  }
  const made = file || drive.get(`f${nextId++}`);
  return loseAnswers ? null : json({ id: made.id, version: made.version });
}

const base64 = text => Buffer.from(text).toString("base64");
chrome.on("Fetch.requestPaused", async ({ requestId, request }) => {
  const reply = (code, body, type) => send("Fetch.fulfillRequest", { requestId, responseCode: code, body: base64(body), responseHeaders: [
    { name: "Content-Type", value: type }, { name: "Access-Control-Allow-Origin", value: "*" }, { name: "Cache-Control", value: "no-store" },
    { name: "Access-Control-Allow-Headers", value: "authorization, content-type" }, { name: "Access-Control-Allow-Methods", value: "GET, POST, PATCH, DELETE" }] });
  if (request.url.includes("/google.js")) {   // give the address of this test a client ID
    const text = readFileSync(join(ROOT, "app", "google.js"), "utf8").replace("http://127.0.0.1:5500", `http://127.0.0.1:${PORT}`);
    return reply(200, text, "text/javascript");
  }
  if (request.url.includes("/gsi/client")) return reply(200, LIBRARY, "text/javascript");
  const result = offline ? null : answer(request);
  return result ? reply(...result, "application/json") : send("Fetch.failRequest", { requestId, errorReason: "ConnectionFailed" });
});
await send("Fetch.enable", { patterns: ["*/google.js*", "https://accounts.google.com/*", "https://www.googleapis.com/*"].map(urlPattern => ({ urlPattern })) });
await send("Page.enable");

/* ---------- using the page ---------- */

/** Wait until some code is true, for 10 seconds at most. */
async function until(code) {
  for (let i = 0; i < 200; i++) {
    try { if (await js(code)) return true; } catch { /* still loading */ }
    await sleep(50);
  }
  console.log(`FAILED: waited too long for ${code}`);
  failed++;
  return false;
}
const open = async (path = "index.html#/data") => {
  await chrome.go("privacy.html");   // so that opening the same page again loads it again
  await chrome.go(path);
  await until(path.startsWith("ide") ? "typeof openHelp === 'function' && typeof session === 'object'" : "typeof useGoogle === 'function' && (location.hash !== '#/data' || !!window.fake)");
};

// Each device's localStorage, and the one in use
const devices = { laptop: {}, phone: {} };
let device = "laptop";
async function use(name) {
  await chrome.go("privacy.html");
  devices[device] = await js("({ ...localStorage })");
  device = name;
  await js(`localStorage.clear(); Object.assign(localStorage, ${JSON.stringify(devices[name])}); 0`);
  await open();
}
async function newDevices() {
  await chrome.go("privacy.html");
  devices.laptop = {};
  devices.phone = {};
  device = "laptop";
  await js("localStorage.clear(); 0");
  await open();
}

const isIdle = "!googleBusy && !dialog.open";
const press = async (action, wait = isIdle) => {
  await js(`document.querySelector('[data-google="${action}"]').click(); 0`);
  await until(wait);
};
const asking = title => `dialog.open && dialog.querySelector("h2")?.textContent === ${JSON.stringify(title)}`;
/** Click a button of the dialog, by its text. */
const choose = async (text, wait = isIdle) => {
  await js(`[...dialog.querySelectorAll("button")].find(b => b.textContent.trim() === ${JSON.stringify(text)}).click(); 0`);
  await until(wait);
};
const status = () => js("document.querySelector('#google-status')?.textContent");
const finish = (id, seconds = 0) => js(`Object.assign(rec("${id}"), { finished: new Date(Date.now() - ${seconds * 1000}).toISOString().replace(/\\.\\d+Z$/, "Z"), result: "solved", tries: 1 }); save(); 0`);
const finished = () => js("Object.keys(state.levels).filter(id => state.levels[id].finished).sort()");
/** Put files in a workspace of the IDE, as { name: text }, making it if necessary. Null deletes one. */
const write = (space, files) => js(`(() => {
  const index = read(IDE_STORE) || { format: 1, current: null, spaces: [], panes: {} };
  const found = index.spaces.find(s => s.name === ${JSON.stringify(space)}), id = found ? found.id : addSpace(index.spaces, ${JSON.stringify(space)});
  const saved = savedSpace(id);
  for (const [name, text] of Object.entries(${JSON.stringify(files)})) if (text === null) delete saved.files[name]; else saved.files[name] = text;
  localStorage.setItem(keyOf(id), JSON.stringify(saved));
  localStorage.setItem(IDE_STORE, JSON.stringify({ ...index, current: index.current || id }));
})()`);
const files = () => js("Object.fromEntries(ideCopy().spaces.map(s => [s.name, s.files]))");
const inDrive = (name, who = "ada") => { const f = [...drives[who].values()].find(file => file.name === name); return f && JSON.parse(f.text); };
const shot = async name => {
  if (!SHOTS) return;
  const { result } = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(SHOTS, `google-${name}.png`), Buffer.from(result.data, "base64"));
};
const ADD = asking("Add the work in this browser to your account?");

try {
  // Signing in for the first time
  await open();
  const [A, B, C] = await js("LEVELS.slice(0, 3).map(l => l.id)");
  await finish(A);
  await write("My files", { "main.py": "print(1)" });
  await open();
  await js("window.counted = []; window.goatcounter = { count: e => counted.push(e.path), filter: () => false }; 0");
  await shot("signed-out");
  await press("sign-in", ADD);
  check("The question says how much work is in the browser and in the account.", await js("dialog.querySelectorAll('p')[0].textContent"),
    "This browser has 1 finished level and 1 workspace. Your account, ada@example.com, has no work in PyTrail yet.");
  await shot("question");
  await choose("Cancel");
  check("Canceling saves nothing about the account, or in Drive.", [await js("localStorage.getItem('pytrail-sync')"), drives.ada.size], [null, 0]);
  await press("sign-in", ADD);
  await choose("Add");
  check("Adding the work in this browser uploads both files.", [await status(), Object.keys(inDrive("progress.json").levels), inDrive("ide.json").spaces[0].files], ["✓ Signed in, and synced.", [A], { "main.py": "print(1)" }]);
  check("The browser's id and account aren't uploaded.", ["install", "account"].map(key => key in inDrive("progress.json")), [false, false]);
  check("A new account is counted once, without anything about it.", await js("counted"), ["account-new"]);
  check("The account's name is filled in, but not its email.", await js("[state.student, document.querySelector('#f-name').value]"), [{ name: "Ada Lovelace", email: "" }, "Ada Lovelace"]);
  check("The progress file has the account's address.", await js("exportData().then(d => d.student.google)"), "ada@example.com");
  await shot("signed-in");
  requests = [];
  await press("sync");
  check("Syncing again with nothing new only looks at the list of files.", requests, ["GET /drive/v3/files"]);

  // The account menu, on both pages
  const items = "document.querySelector('#account-button').click(); [...menu.querySelectorAll('button')].map(b => b.textContent)";
  check("The menu has the account, and Sign out.", (await js(items)).filter(t => !/mode$/.test(t)), ["Ada Lovelaceada@example.com", "Your data", "What's new", "Sign out…"]);
  await shot("menu");
  await open("ide.html");
  check("The IDE's menu has them too.", (await js(items)).filter(t => !/mode$/.test(t)), ["Ada Lovelaceada@example.com", "Your data", "What's new", "Reset layout", "Sign out…"]);
  await js("[...menu.querySelectorAll('button')].at(-1).click(); 0");
  await until(`typeof useGoogle === "function" && ${asking("Sign out?")}`);
  check("Sign out in the IDE opens Your data, and asks.", await js("location.hash"), "#/data");
  await choose("Cancel");

  // A second device
  await use("phone");
  await press("sign-in");
  check("A device with no work gets the account's work without asking.", [await finished(), await files()], [[A], { "My files": { "main.py": "print(1)" } }]);
  await finish(B);
  await write("My files", { "main.py": "print(2)", "new.py": "x = 1" });
  await press("sync");
  await use("laptop");
  await finish(C);
  await press("sync");
  check("Work from two devices is merged.", [await finished(), await files()], [[A, B, C].sort(), { "My files": { "main.py": "print(2)", "new.py": "x = 1" } }]);
  await js("location.hash = '#/start'; 0");
  await use("phone");
  await press("sync");
  check("And the other device gets it.", await finished(), [A, B, C].sort());

  // A conflict, and a deletion
  await write("My files", { "main.py": "phone", "new.py": null });
  await press("sync");
  await use("laptop");
  await write("My files", { "main.py": "laptop" });
  await press("sync");
  check("A file that changed on both is kept twice, and a deleted one is gone.", await files(), { "My files": { "main.py": "laptop", "main_copy.py": "phone" } });
  check("A message names the copy.", await js("document.querySelector('#google-card li').textContent"), "main.py and main_copy.py in My files");
  await shot("conflict");
  await js("document.querySelector('#copies-ok').click(); 0");
  check("The message can be closed.", await js("document.querySelector('#google-card li')"), null);

  // When something goes wrong
  const day = 24 * 60 * 60 * 1000;
  const expire = () => js(`localStorage.setItem(SYNC_STORE, JSON.stringify({ ...read(SYNC_STORE), expires: Date.now() - ${day} })); 0`);
  await expire();
  await js("fake.asked = []; 0");
  await press("sync");
  check("Access that has ended is renewed for the same account.", [await status(), await js("fake.asked")], ["✓ Synced.", [{ prompt: "", login_hint: "ada@example.com" }]]);
  await expire();
  await js("fake.who = 'alan'; 0");
  await press("sync");
  check("Renewing with another account changes nothing.", [(await status()).split(".")[0], drives.alan.size, await js("Google.account().email")], ["That is a different Google account (alan@example", 0, "ada@example.com"]);
  await js("fake.who = 'ada'; fake.problem = 'popup_failed_to_open'; 0");
  await press("sync");
  check("A blocked window is explained.", await status(), "Your browser blocked Google's window. Allow pop-up windows for PyTrail, and try again.");
  await js("fake.problem = ''; 0");
  await press("sync");
  badTokens.add(await js("read(SYNC_STORE).token"));
  await press("sync");
  const ended = await status();
  await press("sync");
  check("If Google refuses the access, trying again renews it.", [ended, await status()], ["PyTrail's access to your Google Drive has ended. Try again to renew it.", "✓ Synced."]);
  offline = true;
  await press("sync");
  check("Being offline is explained.", await status(), "PyTrail couldn't reach Google Drive. Check your internet connection, and try again.");
  offline = false;
  const progress = [...drives.ada.values()].find(f => f.name === "progress.json"), before = { ...progress };
  Object.assign(progress, { version: "99", text: JSON.stringify({ ...JSON.parse(before.text), format: 99 }) });
  await finish(await js("LEVELS[3].id"));
  await press("sync");
  check("A file from a newer version isn't changed.", [await status(), JSON.parse(progress.text).format], ["Your work was saved by a newer version of PyTrail. Reload this page, and try again.", 99]);
  Object.assign(progress, before);

  // An upload that fails, and one whose answer is lost
  const active = () => js("state.active_ms");
  await js("state.active_ms = 100000; save(); 0");
  await press("sync");
  await use("phone");
  await press("sync");
  await js("state.active_ms += 5000; save(); 0");
  await press("sync");
  await use("laptop");
  await js("state.active_ms += 1000; save(); 0");
  failUploads = true;
  await press("sync");
  const first = await active();
  await press("sync");
  failUploads = false;
  await press("sync");
  check("Active time is added once, even if uploads fail.", [first, await active(), inDrive("progress.json").active_ms], [106000, 106000, 106000]);
  await write("My files", { "lost.py": "1" });
  loseAnswers = true;
  await press("sync");
  loseAnswers = false;
  await write("My files", { "lost.py": "2" });
  await press("sync");
  check("If an upload's answer is lost, the next sync still knows what changed.", await files(), { "My files": { "main.py": "laptop", "main_copy.py": "phone", "lost.py": "2" } });

  // Another device replaces an upload made at the same moment
  const ide = [...drives.ada.values()].find(f => f.name === "ide.json"), old = ide.text;
  await write("My files", { "raced.py": "laptop" });
  await press("sync");
  Object.assign(ide, { text: old, version: "1000" });
  await press("sync");
  check("An upload that was replaced is merged again, without losing files.", "raced.py" in inDrive("ide.json").spaces[0].files);
  // Two devices make the same file at once
  drives.ada.set("twin", { id: "twin", name: "ide.json", version: "1", text: JSON.stringify({ app: "pytrail", format: 1, spaces: [{ id: "t", name: "Twin", files: { "t.py": "t" } }], trash: {}, seen: {} }) });
  await press("sync");
  check("If Drive has the same file twice, they become one.", [drives.ada.size, Object.keys(await files()).sort()], [2, ["My files", "Twin"]]);

  // Unsaved text in the IDE
  await js(`(() => { const s = ideCopy().spaces[0], saved = savedSpace(s.id); saved.drafts["main.py"] = "draft"; localStorage.setItem(keyOf(s.id), JSON.stringify(saved)); })()`);
  await press("sync");
  check("Unsaved text stays in the browser, and isn't uploaded.", [await js("savedSpace(ideCopy().spaces[0].id).drafts"), JSON.stringify(inDrive("ide.json")).includes("draft")], [{ "main.py": "draft" }, false]);
  await press("sign-out", asking("Sign out?"));
  check("Signing out says that unsaved text will be lost.", await js("dialog.textContent.includes('1 file in the IDE has unsaved changes, which will be lost')"));
  await choose("Cancel");

  // Erasing reaches the other devices
  await js("for (const id of ['levels', 'files']) document.querySelector('#erase-' + id).click(); document.querySelector('#erase-button').click(); const w = document.querySelector('#erase-word'); w.value = 'erase'; w.dispatchEvent(new Event('input')); document.querySelector('#erase-yes').click(); 0");
  await until(isIdle);
  check("Erasing while signed in also erases the copy in Drive.", [Object.keys(inDrive("progress.json").levels), inDrive("ide.json").spaces.map(s => Object.keys(s.files)), await js("Google.account().email")], [[], [[]], "ada@example.com"]);
  await use("phone");
  await press("sync");
  check("And the work on the other device.", [await finished(), await files()], [[], { "My files": {} }]);

  // Signing out
  await finish(A);
  await write("Labs", { "lab.py": "lab" });
  const install = await js("state.install");
  await js("localStorage.setItem('pytrail-theme', 'dark'); localStorage.setItem('pytrail-month', '2027-01'); 0");
  await press("sign-out", asking("Sign out?"));
  await shot("sign-out");
  await choose("Sign out");
  check("Signing out syncs first, and then erases the work from this browser.",
    [Object.keys(inDrive("progress.json").levels), await finished(), await files(), await js("[localStorage.getItem('pytrail-sync'), state.install !== " + JSON.stringify(install) + ", state.student.name]")],
    [[A], [], { "My files": {} }, [null, true, ""]]);
  check("It keeps the theme, and the month when the browser was counted.", await js("['pytrail-theme', 'pytrail-month'].map(k => localStorage.getItem(k))"), ["dark", "2027-01"]);
  check("It doesn't end access on the other devices.", await js("fake.revoked ?? null"), null);

  // A shared computer, with another student's work on it
  await finish(B);
  await write("My files", { "main.py": "someone else" });
  await press("sign-in", ADD);
  await choose("Erase from this browser…", asking("Erase the work in this browser?"));
  await choose("Erase and sign in");
  check("Erasing instead of adding leaves only the account's work.", [await finished(), await files(), Object.keys(inDrive("progress.json").levels)], [[A], { "My files": {}, Labs: { "lab.py": "lab" } }, [A]]);
  await press("sign-out", asking("Sign out?"));
  offline = true;
  await finish(C);
  await choose("Sign out", asking("Your work isn't synced"));
  check("If syncing fails, signing out says what would be lost.", await js("dialog.textContent.includes('work since the last sync will be lost')"));
  await shot("not-synced");
  await choose("Cancel");
  check("Canceling keeps the work.", [(await finished()).length, await js("!!Google.account()")], [2, true]);
  await press("sign-out", asking("Sign out?"));
  await choose("Sign out", asking("Your work isn't synced"));
  offline = false;
  await choose("Try again");
  check("Trying again finishes signing out.", [Object.keys(inDrive("progress.json").levels).sort(), await finished()], [[A, C].sort(), []]);

  // Erasing before signing in isn't meant for the account
  await js("state = { ...freshState(), erased: Date.now() }; save(); 0");
  await finish(B);
  await press("sign-in", ADD);
  await choose("Add");
  check("Work erased from a browser before signing in stays in the account.", await finished(), [A, B, C].sort());

  // Disconnecting, and connecting again
  await write("Labs", { "gone.py": "1" });
  await press("sync");
  await press("disconnect", asking("Disconnect from Google?"));
  await shot("disconnect");
  await choose("Disconnect");
  check("Disconnecting keeps the work in the browser and in Drive, and forgets the token.",
    [(await finished()).length, drives.ada.size, await js("[Google.account(), read(SYNC_STORE).token ?? null, fake.revoked ?? null]")], [3, 2, [null, null, null]]);
  check("The progress file has no account now.", await js("exportData().then(d => 'google' in d.student)"), false);
  await write("Labs", { "gone.py": null, "lab.py": "edited" });
  await press("sign-in", ADD);
  await choose("Add");
  check("Connecting again continues from the last sync.", (await files()).Labs, { "lab.py": "edited" });
  await press("disconnect", asking("Disconnect from Google?"));
  await js("document.querySelector('#delete-drive').click(); 0");
  await choose("Disconnect");
  check("It can delete the copy in Drive, and then PyTrail's access ends.", [drives.ada.size, await js("[read(SYNC_STORE), fake.revoked.startsWith('ada')]"), (await finished()).length], [0, [null, true], 3]);

  // The other device, whose files in Drive are gone
  await use("laptop");
  const GONE = asking("Save your work in Google Drive again?");
  await press("sync", GONE);
  await choose("Cancel");
  check("If the files in Drive are gone, nothing is uploaded without asking.", [drives.ada.size, await status()], [0, "PyTrail's files aren't in your Google Drive anymore."]);
  await press("sync", GONE);
  await choose("Save again");
  check("After asking, they are saved again.", [drives.ada.size, await status()], [2, "✓ Synced."]);

  // Another browser tab, as a frame
  const tab = "document.querySelector('#tab').contentWindow";
  await finish(A);
  await js("document.body.insertAdjacentHTML('beforeend', '<iframe id=tab src=\"index.html?tab#/toolbox\" width=900 height=600></iframe>'); 0");
  await until(`${tab}.eval("typeof state === 'object'")`);
  await press("sign-out", asking("Sign out?"));
  await choose("Sign out");
  await sleep(300);
  await js(`${tab}.eval("save()"); 0`);
  check("Another tab doesn't bring back the work after signing out.", [await js(`${tab}.eval("Object.keys(state.levels).filter(id => state.levels[id].finished).length")`), await js("JSON.parse(localStorage.pytrail).levels")].map(v => JSON.stringify(v)), ["0", "{}"]);
  await press("sign-in");
  await sleep(300);
  check("And shows the account's work after signing in.", await js(`${tab}.eval("Object.keys(state.levels).filter(id => state.levels[id].finished)")`), [A]);

  // A new account whose first sync fails
  await newDevices();
  await finish(A);
  await js("fake.who = 'alan'; window.counted = []; window.goatcounter = { count: e => counted.push(e.path), filter: () => false }; 0");
  await press("sign-in", ADD);
  failUploads = true;
  await choose("Add");
  const early = await js("counted.length");
  failUploads = false;
  await press("sync");
  await press("sync");
  check("A new account whose first sync fails is counted once, after a sync works.", [early, await js("counted")], [0, ["account-new"]]);
  await press("sign-out", asking("Sign out?"));
  await choose("Sign out");
  await press("sign-in");
  check("Signing out and in again doesn't count it again.", [await js("counted"), await finished()], [["account-new"], [A]]);

  // A phone, and the dark theme
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 800, deviceScaleFactor: 2, mobile: true });
  await js("localStorage.setItem('pytrail-theme', 'dark'); 0");
  await open();
  check("Nothing is too wide for a phone.", await js("document.documentElement.scrollWidth <= innerWidth"));
  await js("document.querySelector('#google-card').scrollIntoView(); 0");
  await shot("phone");
  await send("Emulation.clearDeviceMetricsOverride");

  // Without a client ID, such as on a fork
  await send("Fetch.disable");
  await send("Network.enable");
  await send("Network.setCacheDisabled", { cacheDisabled: true });
  await chrome.go("privacy.html");
  await chrome.go("index.html#/data");
  await until("typeof useGoogle === 'function'");
  check("Without a client ID, there is no sign-in.", await js("[!!document.querySelector('#google-card'), Google.account(), document.body.textContent.includes('sign in with Google')]"), [false, null, false]);
  check("The pages have no errors.", chrome.errors, []);
} catch (e) {
  console.log("ERROR:", e.stack);
  failed++;
} finally {
  chrome.stop();
}
process.exitCode = failed ? 1 : 0;
