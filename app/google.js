/* Signing in with Google, and PyTrail's files in the student's Google Drive, in a hidden folder that only PyTrail can use.
 * It has nothing about what is in the files: the levels page does that. Load it after storage.js and sync.js. See
 * docs/sync.md. */
"use strict";

const SYNC_STORE = "pytrail-sync";   // the account, and what is known about its files; see docs/internals.md

const Google = (() => {
  // A client ID is public, and works only from its own address. Without one, there's no sign-in, such as on a fork
  const CLIENTS = {
    "https://pytrail.org": "",
    "http://127.0.0.1:5500": "697499235992-5d9jotsqqlba94gt25beruoorknm4k99.apps.googleusercontent.com",   // Live Server
  };
  const client = CLIENTS[location.origin] || "";
  const SCOPE = "https://www.googleapis.com/auth/drive.appdata";
  const LIBRARY = "https://accounts.google.com/gsi/client";
  const FILES = "https://www.googleapis.com/drive/v3/files", UPLOADS = "https://www.googleapis.com/upload/drive/v3/files";
  const EARLY_MS = 60000;   // renew access this long before it ends

  /** An error with a message for the student. Its kind is for the code: "canceled", "gone", or "". */
  class Problem extends Error {
    constructor(message, kind = "") {
      super(message);
      this.kind = kind;
    }
  }

  /* ---------- the account ---------- */

  /* What is saved has the account ({ id, name, email, picture }), whether it's connected, a random id for this browser
   * (device), the token and when it expires, when the last sync was (synced), and files, which has what is known about each
   * file in Drive. After disconnecting, it's kept without the token, so that connecting again continues from there. */
  const saved = () => read(SYNC_STORE);
  const change = changes => localStorage.setItem(SYNC_STORE, JSON.stringify({ ...saved(), ...changes }));

  /** The account that is signed in, or null. */
  function account() {
    const record = saved();
    return client && record && record.connected ? record.account : null;
  }

  let loading = null, trial = null;   // trial is the access of an account that isn't connected yet

  /** Load Google's library, before it's needed: its window opens only right after a click. */
  function load() {
    loading = loading || new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = LIBRARY;
      script.onload = resolve;
      script.onerror = () => {
        loading = null;   // so that the next click tries again
        reject(new Problem("PyTrail couldn't load Google's sign-in. Check your internet connection, and whether your network or an extension blocks Google."));
      };
      document.head.append(script);
    });
    return loading;
  }

  /** Open Google's window to get access. Call this only after a click, or the browser blocks the window. */
  async function askGoogle(options) {
    await load();
    const response = await new Promise((resolve, reject) => {
      window.google.accounts.oauth2.initTokenClient({
        client_id: client,
        scope: SCOPE,
        callback: resolve,
        error_callback: e => reject(e.type === "popup_closed" ? new Problem("Google's window was closed before you signed in.", "canceled")
          : new Problem("Your browser blocked Google's window. Allow pop-up windows for PyTrail, and try again.")),
      }).requestAccessToken(options);
    });
    if (response.error === "access_denied") throw new Problem("PyTrail doesn't have permission to use your Google Drive. If you use a school account, your school may need to allow PyTrail.", "canceled");
    if (response.error) throw new Problem(`Google couldn't sign you in (${response.error}).`);
    if (!String(response.scope).split(" ").includes(SCOPE)) throw new Problem("PyTrail needs permission to save its data in your Google Drive. Sign in again, and allow that.");
    return { token: response.access_token, expires: Date.now() + response.expires_in * 1000 };
  }

  /** Ask for an account, without connecting to it yet. Returns the account. */
  async function choose() {
    trial = null;
    const access = await askGoogle({ prompt: "select_account" });
    const chosen = await whoHas(access);
    trial = access;
    return chosen;
  }

  async function whoHas(access) {
    const { user } = await (await request("https://www.googleapis.com/drive/v3/about?fields=user", {}, access)).json();
    return { id: user.permissionId, name: user.displayName || "", email: user.emailAddress || "", picture: user.photoLink || "" };
  }

  /**
   * Connect to the account that was chosen. If it's the one that was disconnected, continue from its last sync. If it's new,
   * which means that it has no files, it's counted after the first sync that works.
   */
  function connect(chosen, isNew) {
    const record = saved(), isSame = record && record.account.id === chosen.id;
    localStorage.setItem(SYNC_STORE, JSON.stringify({ device: randomId(), files: {}, ...(isSame && record), account: chosen, connected: true, isNew, ...trial }));
    trial = null;
  }

  /** Stop using the account in this browser. Unless forget is true, remember the last sync. */
  function disconnect(forget) {
    if (forget) localStorage.removeItem(SYNC_STORE);
    else change({ connected: false, token: undefined, expires: undefined });
  }

  /** Get access if it has ended. Call this only after a click, and before the other functions that use Drive. */
  async function renew() {
    const { token, expires, account: mine } = saved();
    if (token && expires > Date.now() + EARLY_MS) return;
    const access = await askGoogle({ prompt: "", login_hint: mine.email }), found = await whoHas(access);
    if (found.id !== mine.id) throw new Problem(`That is a different Google account (${found.email}). Use ${mine.email}, or sign out of PyTrail first.`);
    change({ ...access, account: found });
  }

  /** End PyTrail's access to the account, on every device. */
  async function revoke() {
    await load();
    await new Promise(resolve => { window.google.accounts.oauth2.revoke(saved().token, resolve); });
  }

  /* ---------- files in Drive ---------- */

  async function request(url, options = {}, access = trial || saved()) {
    let response;
    try {
      response = await fetch(url, { ...options, headers: { ...options.headers, Authorization: `Bearer ${access.token}` } });
    } catch (e) {
      throw new Problem("PyTrail couldn't reach Google Drive. Check your internet connection, and try again.");
    }
    if (response.ok) return response;
    if (response.status === 401) {
      if (!trial && saved()) change({ token: undefined, expires: undefined });
      throw new Problem("PyTrail's access to your Google Drive has ended. Try again to renew it.");
    }
    if ((await response.text()).includes("storageQuotaExceeded")) throw new Problem("Your Google Drive is full. Make room in your Google account, and try again.");
    throw new Problem(`Google Drive isn't working right now (error ${response.status}). Try again later.`);
  }

  /** List PyTrail's files, oldest first, as { id, name, version }. */
  async function list() {
    const query = new URLSearchParams({ spaces: "appDataFolder", orderBy: "createdTime", pageSize: 100, fields: "files(id,name,version)" });
    return (await (await request(`${FILES}?${query}`)).json()).files;
  }

  /** Read a file made by PyTrail, whose format must not be newer than this page understands. */
  async function download({ id }, format) {
    let data;
    try { data = await (await request(`${FILES}/${id}?alt=media`)).json(); } catch (e) {
      throw e instanceof Problem ? e : new Problem("PyTrail's file in your Google Drive couldn't be read.");
    }
    if (data.format > format) throw new Problem("Your work was saved by a newer version of PyTrail. Reload this page, and try again.");
    return data;
  }

  /** Replace a file, or make one if there's no id. Returns its id and version. */
  async function upload(id, name, data) {
    const type = "application/json; charset=UTF-8", fields = "fields=id,version";
    if (id) return (await request(`${UPLOADS}/${id}?uploadType=media&${fields}`, { method: "PATCH", headers: { "Content-Type": type }, body: JSON.stringify(data) })).json();
    const boundary = `pytrail-${randomId()}`, parts = [{ name, parents: ["appDataFolder"] }, data];
    const body = `${parts.map(part => `--${boundary}\r\nContent-Type: ${type}\r\n\r\n${JSON.stringify(part)}\r\n`).join("")}--${boundary}--`;
    return (await request(`${UPLOADS}?uploadType=multipart&${fields}`, { method: "POST", headers: { "Content-Type": `multipart/related; boundary=${boundary}` }, body })).json();
  }

  const remove = ({ id }) => request(`${FILES}/${id}`, { method: "DELETE" });

  /* ---------- syncing ---------- */

  const isSynced = name => !!(saved() && saved().files[name]);
  const remember = (name, known) => change({ files: { ...saved().files, [name]: known } });

  /** Forget the last sync of some files, or of every file, so that the next one deletes nothing. */
  function forget(names = Object.keys((saved() || { files: {} }).files)) {
    if (!saved()) return;
    const files = { ...saved().files };
    for (const name of names) delete files[name];
    change({ files });
  }

  /**
   * Sync one file. The part is an object with its name and format, and with functions for this browser's copy: body() returns
   * what to upload, merge(data, base) changes it to include another copy, and baseOf(body) returns what to remember as the
   * base for the next merge. The base is null if it isn't known.
   *
   * Drive can't refuse an upload because the file changed a moment ago. So each file counts the uploads from each browser
   * (seen), and if this browser's last one is missing, another browser replaced it, and the base isn't known.
   */
  async function syncFile(part, listed) {
    const { name, format } = part, [file, ...extras] = listed.filter(f => f.name === name), { device } = saved();
    let known = saved().files[name];
    if (known && !file) throw new Problem("PyTrail's files aren't in your Google Drive anymore.", "gone");
    // Two browsers may have made the same file at once, so merge any extra ones before deleting them
    for (const other of extras) part.merge(await download(other, format), null);
    if (file && !(known && known.id === file.id && known.version === file.version)) {
      const { seen = {}, ...data } = await download(file, format), mine = seen[device] || 0;
      const isKnown = known && known.id === file.id && mine >= known.seen[device];
      // If it has one more upload than this browser knows of, that one worked, but the answer was lost
      part.merge(data, !isKnown ? null : mine > known.seen[device] && "next" in known ? known.next : known.base);
      // This browser has everything in that copy now, so it's the base, even if the upload fails
      known = { id: file.id, version: file.version, seen: { ...seen, [device]: mine }, hash: Sync.hash(data), base: part.baseOf(data) };
      remember(name, known);
    }
    const data = part.body(), hash = Sync.hash(data);
    if (!known || hash !== known.hash || extras.length) {
      const seen = { ...(known && known.seen), [device]: ((known && known.seen[device]) || 0) + 1 };
      if (known) remember(name, { ...known, next: part.baseOf(data) });
      const { id, version } = await upload(known && known.id, name, { ...data, seen });
      remember(name, { id, version, seen, hash, base: part.baseOf(data) });
    }
    for (const other of extras) await remove(other);
  }

  /** Sync some files. Only one tab does this at a time. */
  function sync(parts) {
    const run = async () => {
      const listed = await list();
      for (const part of parts) await syncFile(part, listed);
      if (saved().isNew) countAccount();
      change({ synced: Date.now(), isNew: undefined });
    };
    return navigator.locks ? navigator.locks.request(SYNC_STORE, run) : run();
  }

  const syncedAt = () => (saved() || {}).synced || 0;
  return { Problem, isAvailable: !!client, account, syncedAt, load, choose, connect, disconnect, renew, revoke, list, download, remove, isSynced, forget, sync };
})();

drawAccountButton();
addEventListener("storage", e => { if (e.key === SYNC_STORE) drawAccountButton(); });
