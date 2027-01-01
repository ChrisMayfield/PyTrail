/* Merges progress that was saved in two places, such as two browser tabs. It has no page code, so that the tests can
 * run it in Node. Times that end in _at, and the time of erasing, are in milliseconds, and 0 means never. */
"use strict";

const Sync = (() => {
  const RANK = { solved: 2, shown: 1 };   // an unfinished level has 0
  const ms = time => Date.parse(time) || 0;
  const earlier = (a, b) => (!a || !b ? a || b : ms(a) <= ms(b) ? a : b);

  /** A date such as 2027-01-31, in the student's time zone. */
  function dayOf(time) {
    const d = new Date(time);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  /** JSON with its keys in order, so that equal objects are equal text. */
  const ordered = value => JSON.stringify(value, (_, v) => (v && typeof v === "object" && !Array.isArray(v)
    ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v));

  /**
   * Choose between two values by comparing the scores in two lists, where the first difference decides and more is
   * better. A tie goes by the text of the values, so that the order they were given in never matters.
   */
  function better(a, b, scoresA, scoresB) {
    for (let i = 0; i < scoresA.length; i++) if (scoresA[i] !== scoresB[i]) return scoresA[i] > scoresB[i] ? a : b;
    return ordered(a) >= ordered(b) ? a : b;
  }

  /** Combine two lists, keeping one of any items with the same key, in order of their times. */
  function combine(a, b, keyOf) {
    const found = new Map();
    for (const item of [...a, ...b]) {
      const key = keyOf(item), old = found.get(key);
      if (!old || ms(item.at) < ms(old.at)) found.set(key, item);
    }
    return [...found].sort(([j, x], [k, y]) => ms(x.at) - ms(y.at) || (j < k ? -1 : 1)).map(([, item]) => item);
  }
  const loadKey = load => JSON.stringify([load.email, load.install]);
  const emailKey = change => JSON.stringify([change.at, change.email]);

  /**
   * Merge two records of a level. The one that is further along is kept whole, so that its time, attempts, and pastes
   * agree for the autograder, but the answer on the screen is the one that was edited last.
   */
  function mergeRecord(a, b) {
    // A tie goes by only what is kept from one record, since the rest is changed below, and merging again must give the same one
    const kept = r => ordered([r.attempts, r.load, r.finished && [r.finished, r.hint, r.shown, r.misses, r.pasted]]);
    const score = r => [RANK[r.result] || 0, r.finished ? -ms(r.finished) : 0, r.tries || 0, "load" in r ? 0 : 1, r.active_ms || 0, kept(r)];
    const merged = { ...better(a, b, score(a), score(b)) };
    merged.first_seen = earlier(a.first_seen, b.first_seen);
    for (const key of ["tries", "active_ms"]) merged[key] = Math.max(a[key] || 0, b[key] || 0);
    if (!merged.finished) {   // these can change without another attempt
      for (const key of ["hint", "shown"]) merged[key] = !!(a[key] || b[key]);
      for (const key of ["misses", "pasted"]) merged[key] = Math.max(a[key] || 0, b[key] || 0);
    }
    const draft = r => ({ draft: r.draft ?? null, draftType: r.draftType, draft_at: r.draft_at || 0 });
    const scoreDraft = r => [r.draft_at || 0, (r.draft ?? null) === null ? 0 : 1];
    return Object.assign(merged, better(draft(a), draft(b), scoreDraft(a), scoreDraft(b)));
  }

  /** What is left of some progress that was erased in another place, which is only what was done since then. */
  function sinceErased(state, erased) {
    const touched = r => Math.max(ms(r.first_seen), ms(r.finished), r.draft_at || 0);
    const levels = Object.fromEntries(Object.entries(state.levels).filter(([, r]) => touched(r) > erased));
    const used = new Set(Object.values(levels).map(r => r.load));
    return {
      ...state, levels,
      created: null,
      student: state.student_at > erased ? state.student : { name: "", email: "" },
      current: state.current_at > erased ? state.current : null,
      days: state.days.filter(day => day > dayOf(erased)),
      emails: state.emails.filter(change => ms(change.at) > erased),
      loads: state.loads.map((load, i) => (used.has(i) ? load : null)),   // the others keep their places
      active_ms: 0,
      asked: false,
    };
  }

  /**
   * Merge two copies of the saved progress, both in the current format, without changing either one. The result is the
   * same in either order, and has no install, since that belongs to a browser. If one copy was erased, what the other
   * had before then is dropped.
   *
   * If the two copies were the same at some point, base is the total active time then, so that the time each one has
   * added since is counted. Without it, the larger total is used.
   */
  function mergeProgress(mine, theirs, base = null) {
    const erased = Math.max(mine.erased || 0, theirs.erased || 0);
    const same = (mine.erased || 0) === (theirs.erased || 0);
    const [a, b] = [mine, theirs].map(state => ((state.erased || 0) < erased ? sinceErased(state, erased) : state));

    const loads = combine(a.loads.filter(Boolean), b.loads.filter(Boolean), loadKey);
    const places = new Map(loads.map((load, i) => [loadKey(load), i]));
    const records = state => new Map(Object.entries(state.levels).map(([id, r]) => {
      const record = { ...r };
      if (state.loads[r.load]) record.load = places.get(loadKey(state.loads[r.load]));
      return [id, record];
    }));
    const [left, right] = [records(a), records(b)], levels = {};
    for (const id of [...new Set([...left.keys(), ...right.keys()])].sort()) {
      levels[id] = left.has(id) && right.has(id) ? mergeRecord(left.get(id), right.get(id)) : left.get(id) || right.get(id);
    }

    const student = better(a, b, ...[a, b].map(s => [s.student_at || 0, s.student.email ? 1 : 0, s.student.name ? 1 : 0, ordered(s.student)]));
    const place = better(a, b, ...[a, b].map(s => [s.current_at || 0, s.current ? 1 : 0, s.current || ""]));
    return {
      app: mine.app,
      format: mine.format,
      created: earlier(a.created, b.created),
      erased,
      student: { ...student.student },
      student_at: student.student_at || 0,
      current: place.current,
      current_at: place.current_at || 0,
      levels,
      days: [...new Set([...a.days, ...b.days])].sort(),
      active_ms: same && base !== null ? b.active_ms + Math.max(0, a.active_ms - base) : Math.max(a.active_ms, b.active_ms),
      loads,
      emails: combine(a.emails, b.emails, emailKey),
      asked: a.asked || b.asked,
    };
  }

  return { dayOf, mergeProgress };
})();

if (typeof module !== "undefined" && module.exports) module.exports = Sync;
