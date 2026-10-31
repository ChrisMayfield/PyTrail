/* Solve every level through the real app in headless Chrome, and report any that fail.
 *
 * Usage: node check_browser.mjs [--sample]
 *
 * Needs Node 22 or later (for the built-in fetch and WebSocket), Python 3 (to serve this folder), and
 * Google Chrome or Chromium. With --sample, it also exports a progress file and saves it as
 * grader/python-refresher.json, the sample the autograder tests use. Headless Chrome never has focus,
 * so the app's clock doesn't run; the sample gets made-up active times before it is exported.
 */
import { spawn, execSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const SAMPLE = process.argv.includes("--sample");
const HTTP_PORT = 8149, CDP_PORT = 9333;
const sleep = ms => new Promise(r => setTimeout(r, ms));

function findChrome() {
  for (const name of ["google-chrome", "chromium", "chromium-browser"]) {
    try { execSync(`command -v ${name}`, { stdio: "ignore" }); return name; } catch { /* try the next one */ }
  }
  const mac = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
  try { execSync(`test -x "${mac}"`); return mac; } catch { /* not a Mac */ }
  throw new Error("Couldn't find Chrome or Chromium");
}

const profile = mkdtempSync(join(tmpdir(), "refresher-chrome-"));
const server = spawn("python3", ["-m", "http.server", String(HTTP_PORT), "--bind", "127.0.0.1"], { cwd: HERE, stdio: "ignore" });
const chrome = spawn(findChrome(), ["--headless=new", `--remote-debugging-port=${CDP_PORT}`, `--user-data-dir=${profile}`,
  "--window-size=1280,900", "--no-first-run", "about:blank"], { stdio: "ignore" });

let ws;
function cleanUp() {
  if (ws) ws.close();
  chrome.kill();
  server.kill();
  setTimeout(() => rmSync(profile, { recursive: true, force: true }), 500);
}

try {
  let targets;
  for (let i = 0; i < 40 && !targets; i++) {
    try { targets = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json(); } catch { await sleep(250); }
  }
  ws = new WebSocket(targets.find(t => t.type === "page").webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener("open", r));
  let id = 0;
  const pending = new Map();
  ws.addEventListener("message", ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    if (m.method === "Runtime.exceptionThrown") console.log("Page error:", m.params.exceptionDetails.exception?.description);
  });
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const js = async expr => {
    const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || "evaluation failed");
    return r.result.result.value;
  };
  const go = async hash => { await send("Page.navigate", { url: `http://127.0.0.1:${HTTP_PORT}/index.html${hash}` }); await sleep(250); };
  await send("Runtime.enable");

  await go("");
  for (let i = 0; i < 60; i++) {
    try { if (await js("typeof LEVELS !== 'undefined'")) break; } catch { /* still loading */ }
    await sleep(250);
  }
  const ids = await js("LEVELS.map(l => l.id)");
  const fails = [];
  for (const levelId of ids) {
    await go("#/level/" + levelId);
    const L = `BY_ID[${JSON.stringify(levelId)}]`;
    const type = await js(`${L}.type`);
    if (type === "write") await js(`document.querySelector(".CodeMirror").CodeMirror.setValue(${L}.solution)`);
    if (type === "fill") await js(`document.querySelectorAll(".blank").forEach((b, i) => { b.value = ${L}.blanks[i]; b.dispatchEvent(new Event("input")); })`);
    if (type === "predict") {
      await js(`(() => { const L = ${L};
        if (L.items) document.querySelectorAll(".item input").forEach((b, i) => { b.value = L.items[i].answer; b.dispatchEvent(new Event("input")); });
        else { const a = document.querySelector("#answer"); a.value = L.output; a.dispatchEvent(new Event("input")); } })()`);
    }
    if (type === "choose") await js(`${L}.questions.forEach((q, qi) => document.querySelectorAll(".question")[qi].querySelectorAll(".option")[q.answer].click())`);
    if (type === "click") {
      const steps = await js(`${L}.steps.length`);
      for (let s = 1; s <= steps; s++) {
        await js(`[...${L}.code.matchAll(/\\{\\{(.+?)\\|([\\d,]+)\\}\\}/g)].forEach((m, k) => {
          if (m[2].split(",").map(Number).includes(${s})) document.querySelector('.tok[data-k="' + k + '"]').click(); })`);
        if (s < steps) { await js(`document.querySelector("#check-button").click()`); await sleep(150); }
      }
    }
    await js(`document.querySelector("#check-button").click()`);
    for (let i = 0; i < 40 && await js(`document.querySelector("#check-button").disabled`); i++) await sleep(150);
    if (await js(`resultOf(${JSON.stringify(levelId)})`) !== "solved") {
      fails.push(`${levelId}: ${await js(`document.querySelector("#feedback").textContent.trim()`)}`);
    }
  }
  console.log(`Solved ${ids.length - fails.length} of ${ids.length} levels in the browser.`);
  for (const f of fails) console.log("  FAILED", f);

  if (SAMPLE) {
    const data = await js(`(async () => {
      state.student = { name: "Ada Lovelace", eid: "lovelaam" };
      let k = 0;
      for (const r of Object.values(state.levels)) {
        r.active_ms = (40 + (k++ * 7) % 90) * 1000;
        r.attempts.forEach((a, i) => { a.t = Math.round(r.active_ms / 1000) - (r.attempts.length - 1 - i) * 5; });
      }
      state.active_ms = Object.values(state.levels).reduce((sum, r) => sum + r.active_ms, 0);
      state.days = ["2026-11-02", "2026-11-04", "2026-11-09"];
      return await exportData();
    })()`);
    writeFileSync(join(HERE, "grader", "python-refresher.json"), JSON.stringify(data, null, 1));
    console.log("Saved grader/python-refresher.json");
  }
  process.exitCode = fails.length ? 1 : 0;
} catch (e) {
  console.log("ERROR:", e.message);
  process.exitCode = 2;
} finally {
  cleanUp();
}
