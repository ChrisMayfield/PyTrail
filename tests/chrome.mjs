/* Serve app/ and open it in headless Chrome, for the browser checks.
 * Needs Node 22 or later (for the built-in fetch and WebSocket), Python 3, and Google Chrome or Chromium.
 */
import { spawn, execSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
export const sleep = ms => new Promise(r => setTimeout(r, ms));
const CHROME_WAIT = 60000;   // how long to wait for Chrome to start, in ms

function findChrome() {
  for (const name of ["google-chrome", "chromium", "chromium-browser"]) {
    try { execSync(`command -v ${name}`, { stdio: "ignore" }); return name; } catch { /* try the next one */ }
  }
  const mac = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
  try { execSync(`test -x "${mac}"`); return mac; } catch { /* not a Mac */ }
  throw new Error("Couldn't find Chrome or Chromium");
}

/**
 * Start the server and Chrome. Each check needs its own two ports, so that they can run at the same time.
 * Returns { js, go, send, on, errors, stop }: js(code) evaluates code in the page, go(path) opens a page of the app,
 * send(method, params) is any DevTools command, on(method, act) calls a function at each DevTools event, and errors lists the
 * page's uncaught errors.
 */
export async function startChrome(httpPort, cdpPort) {
  // Something else on these ports would be tested instead, without any error, so stop if they are taken
  for (const port of [httpPort, cdpPort]) {
    try {
      await fetch(`http://127.0.0.1:${port}/`, { signal: AbortSignal.timeout(500) });
      console.log(`ERROR: port ${port} is already in use; stop whatever is using it, and try again.`);
      process.exit(2);
    } catch { /* free, as it should be */ }
  }

  const profile = mkdtempSync(join(tmpdir(), "pytrail-chrome-"));
  const server = spawn("python3", ["-m", "http.server", String(httpPort), "--bind", "127.0.0.1"], { cwd: join(ROOT, "app"), stdio: "ignore" });
  const chrome = spawn(findChrome(), ["--headless=new", `--remote-debugging-port=${cdpPort}`, `--user-data-dir=${profile}`,
    "--window-size=1280,900", "--no-first-run", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  let chromeErrors = "";   // the end of what Chrome printed, to report if it doesn't start
  chrome.stderr.on("data", data => { chromeErrors = (chromeErrors + data).slice(-4000); });

  let ws, cleaned = false;
  function stop() {
    if (cleaned) return;
    cleaned = true;
    if (ws) ws.close();
    chrome.kill();
    server.kill();
    setTimeout(() => rmSync(profile, { recursive: true, force: true }), 500);
  }

  // Stop the server and Chrome even if the check is interrupted: by Ctrl-C or another signal, or by its
  // output being piped into a program that exits early (Ex: head), which makes the next write fail with
  // EPIPE. Without this, both keep running, and the next check finds their ports in use.
  function quit(code) {
    stop();
    setTimeout(() => process.exit(code), 600);   // after the profile is removed
  }
  for (const [signal, code] of [["SIGINT", 130], ["SIGTERM", 143], ["SIGHUP", 129]]) process.on(signal, () => quit(code));
  process.stdout.on("error", e => { if (e.code === "EPIPE") quit(1); else throw e; });
  process.on("exit", () => { chrome.kill(); server.kill(); });   // a last resort, if Node exits any other way

  try {
    // Chrome usually starts in a second or two, but can take much longer on a busy GitHub runner
    let page;
    const deadline = Date.now() + CHROME_WAIT;
    while (!page && Date.now() < deadline && chrome.exitCode === null && chrome.signalCode === null) {
      try {
        const response = await fetch(`http://127.0.0.1:${cdpPort}/json`, { signal: AbortSignal.timeout(5000) });
        page = (await response.json()).find(t => t.type === "page");
      } catch { /* not ready yet */ }
      if (!page) await sleep(250);
    }
    if (!page) {
      const why = Date.now() < deadline ? "it exited early" : `no answer after ${CHROME_WAIT / 1000} seconds`;
      throw new Error(`Chrome didn't start (${why}). It printed:\n${chromeErrors.trim() || "(nothing)"}`);
    }
    ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise(r => ws.addEventListener("open", r));
  } catch (e) {
    console.log("ERROR:", e.message);
    process.exitCode = 2;
    stop();
    await sleep(600);
    process.exit(2);
  }

  let id = 0;
  const pending = new Map(), errors = [], listeners = new Map();
  ws.addEventListener("message", ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    if (listeners.has(m.method)) listeners.get(m.method)(m.params);
    if (m.method === "Runtime.exceptionThrown") {
      errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
      console.log("Page error:", errors.at(-1));
    }
  });
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const js = async expr => {
    const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || "evaluation failed");
    return r.result.result.value;
  };
  const go = async path => { await send("Page.navigate", { url: `http://127.0.0.1:${httpPort}/${path}` }); await sleep(250); };
  await send("Runtime.enable");
  return { js, go, send, on: (method, act) => listeners.set(method, act), errors, stop };
}
