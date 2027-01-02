/* Merges work that was saved in two places: progress, such as in two browser tabs, and the IDE's files. It has no page
 * code, so that the tests can run it in Node. Times that end in _at, and the time of erasing, are in milliseconds, and 0
 * means never. */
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
    // A tie goes by only what is kept from one record, since the rest is changed below, and merging again must give the
    // same one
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

  /* ---------- the IDE's files ---------- */

  /* A copy of the IDE's files is { spaces, trash }. Each workspace is { id, name, files }, and { lab } if it's for one, where
   * files maps names to text. The trash is like the files of TRASH in storage.js. */

  /** The first of some names that isn't taken, ignoring case: what makeName returns for 0, 1, 2, and so on. */
  function freeName(taken, makeName) {
    const used = new Set(taken.map(name => name.toLowerCase()));
    for (let n = 0; ; n++) if (!used.has(makeName(n).toLowerCase())) return makeName(n);
  }

  /** What to call a copy of a file or a workspace. The first is for n = 1, and with 0, it's the same name. */
  const copyOfFile = (name, n) => (n ? name.replace(/(\.[^.\/]*)?$/, `_copy${n > 1 ? n : ""}$1`) : name);
  const copyOfSpace = (name, n) => (n ? `${name.slice(0, 32)} copy${n > 1 ? ` ${n}` : ""}` : name);

  /** A short code for some text, so that a change can be noticed without keeping the old text. It isn't for security. */
  function hash(item) {
    const text = typeof item === "string" ? item : ordered(item);
    let a = 0xDEADBEEF, b = 0x41C6CE57;
    for (let i = 0; i < text.length; i++) {
      const code = text.charCodeAt(i);
      a = Math.imul(a ^ code, 2654435761);
      b = Math.imul(b ^ code, 1597334677);
    }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return `${text.length}-${(4294967296 * (2097151 & b) + (a >>> 0)).toString(36)}`;
  }
  const hashes = files => Object.fromEntries(Object.entries(files).map(([name, item]) => [name, hash(item)]));

  /** What to remember about a copy of the files after a sync, which is the base for merging the next time. */
  const baseOf = ({ spaces, trash }) => ({ spaces: spaces.map(({ id, name, files }) => ({ id, name, files: hashes(files) })), trash: hashes(trash) });

  /** Find files that were only renamed since the last sync, if it's clear which: a Map from each old name to the new one. */
  function findRenames(base, files) {
    const gone = [...base.keys()].filter(name => !files.has(name)), added = [...files.keys()].filter(name => !base.has(name));
    const renames = new Map();
    for (const name of gone) {
      const same = added.filter(other => hash(files.get(other)) === base.get(name));
      if (same.length === 1 && gone.filter(other => base.get(other) === base.get(name)).length === 1) renames.set(name, same[0]);
    }
    return renames;
  }

  function rename(files, old, name) {
    files.set(name, files.get(old));
    files.delete(old);
  }

  /**
   * Merge the files of a workspace. The base has the hash of each one at the last sync, or is null. Unsaved lists files of
   * mine with unsaved text, and starter has a lab's own files. Returns a Map of the files, and the copies made, as
   * { file, copy }.
   */
  function mergeFiles(base, mine, theirs, unsaved, starter) {
    const old = new Map(Object.entries(base || {})), [a, b] = [mine, theirs].map(files => new Map(Object.entries(files)));
    const isUnsaved = name => unsaved.includes(name);
    const renames = [[findRenames(old, a), b], [findRenames(old, b), a]];   // and the files that still have the old names
    for (const [found, others] of renames) {
      for (const [from, to] of found) {
        if (!others.has(from) || others.has(to) || (others === a && isUnsaved(from))) continue;   // not clear, so keep both files
        rename(others, from, to);
        rename(old, from, to);
      }
    }

    const merged = new Map(), conflicts = [];
    const isChanged = (files, name) => !old.has(name) || hash(files.get(name)) !== old.get(name) || (files === a && isUnsaved(name));
    const isNothing = text => !text.trim() || Object.values(starter).includes(text);
    for (const name of new Set([...b.keys(), ...a.keys()])) {
      const [my, their] = [a.get(name), b.get(name)];
      if (my === undefined || their === undefined) {   // it's new, or else it was deleted in the other place
        const files = my === undefined ? b : a;
        if (isChanged(files, name)) merged.set(name, files.get(name));
      } else if (my === their || !isChanged(b, name)) merged.set(name, my);
      else if (!isChanged(a, name) || (isNothing(my) && !isUnsaved(name))) merged.set(name, their);
      else {
        merged.set(name, my);
        if (!isNothing(their)) conflicts.push(name);
      }
    }
    const copies = [];
    for (const file of conflicts) {
      const text = b.get(file), names = [...merged.keys()];
      const isCopy = name => merged.get(name) === text && name.startsWith(copyOfFile(file, 1).replace(/\.[^.]*$/, ""));
      if (names.some(isCopy)) continue;   // from merging the same files before
      const copy = freeName([...names, ...a.keys(), ...b.keys()], n => copyOfFile(file, n + 1));
      merged.set(copy, text);
      copies.push({ file, copy });
    }
    return { files: merged, copies };
  }

  /** Pair the workspaces of two places that are the same one: by id, or else by lab, or else by name. */
  function pairSpaces(mine, theirs) {
    const pairs = new Map(), left = new Set(mine);   // from each of theirs to mine
    for (const isSame of [(a, b) => a.id === b.id, (a, b) => a.lab && a.lab === b.lab, (a, b) => a.name.toLowerCase() === b.name.toLowerCase()]) {
      for (const space of theirs) {
        const match = !pairs.has(space) && [...left].find(other => isSame(other, space));
        if (!match) continue;
        pairs.set(space, match);
        left.delete(match);
      }
    }
    return pairs;
  }

  /** Merge the trash. An item that changed in both places is mine, since it has no room for copies. */
  function mergeTrash(base, mine, theirs) {
    const merged = {};
    for (const name of new Set([...Object.keys(theirs), ...Object.keys(mine)])) {
      const has = [mine, theirs].map(trash => Object.hasOwn(trash, name));
      const [my, their] = [mine, theirs].map((trash, i) => has[i] && (!base || !Object.hasOwn(base, name) || hash(trash[name]) !== base[name]));
      if (my) merged[name] = mine[name];
      else if (their || (has[0] && has[1])) merged[name] = theirs[name];   // or else it was restored, or deleted forever
    }
    return merged;
  }

  /**
   * Merge this browser's copy of the IDE's files with another one, without changing either. The base is what baseOf()
   * returned for the last copy that both had, or null if that isn't known, and then nothing is deleted. In options,
   * unsaved maps the ids of my workspaces to the names of their files with unsaved text, and labs is the list of labs.
   *
   * If a file changed in both places, mine keeps the name, and theirs is a copy. A workspace that both have gets the id of
   * theirs, so that every device ends up with the same ids. Returns the merged { spaces, trash }, with ids, from each id
   * of mine that is different now to the new one, and copies, a list of { space, file, copy } with names to show.
   */
  function mergeSpaces(base, mine, theirs, { unsaved = {}, labs = [] } = {}) {
    const pairs = pairSpaces(mine.spaces, theirs.spaces), before = new Map((base ? base.spaces : []).map(space => [space.id, space]));
    const spaces = [], ids = {}, copies = [], unsavedIn = space => unsaved[space.id] || [];
    const starterOf = lab => (labs.find(l => l.id === lab) || { files: {} }).files;
    /** Whether to keep a workspace that only one place has: if it's new, or has a file that changed since it was deleted. */
    const isKept = space => {
      const old = before.get(space.id);
      return !old || Object.entries(space.files).some(([name, text]) => !Object.hasOwn(old.files, name) || hash(text) !== old.files[name]);
    };

    for (const space of theirs.spaces) {
      const match = pairs.get(space);
      if (!match) {
        if (isKept(space)) spaces.push({ ...space, files: { ...space.files } });
        continue;
      }
      // If they were different workspaces at the last sync, and have the same name now, there is no base for both
      const known = new Set([before.get(space.id), before.get(match.id)].filter(Boolean)), old = known.size === 1 ? [...known][0] : null;
      const lab = space.lab || match.lab, merged = mergeFiles(old && old.files, match.files, space.files, unsavedIn(match), starterOf(lab));
      const name = old && match.name !== old.name ? match.name : space.name;
      if (match.id !== space.id) ids[match.id] = space.id;
      spaces.push({ id: space.id, name, ...(lab && { lab }), files: Object.fromEntries(merged.files) });
      copies.push(...merged.copies.map(copy => ({ space: space.id, ...copy })));
    }
    const paired = new Set(pairs.values()), alone = mine.spaces.filter(space => !paired.has(space));
    const kept = alone.filter(space => isKept(space) || unsavedIn(space).length);
    if (!spaces.length && !kept.length) kept.push(...alone.slice(0, 1));   // each place deleted what the other had, but the IDE needs one
    spaces.push(...kept.map(space => ({ ...space, files: { ...space.files } })));

    // Two workspaces may have the same name or lab now, if they changed in different places
    const names = [], used = new Set();
    for (const space of spaces) {
      space.name = freeName(names, n => copyOfSpace(space.name, n));
      names.push(space.name);
      if (used.has(space.lab)) delete space.lab;
      else if (space.lab) used.add(space.lab);
    }
    for (const copy of copies) copy.space = spaces.find(space => space.id === copy.space).name;
    return { spaces, trash: mergeTrash(base && base.trash, mine.trash, theirs.trash), ids, copies };
  }

  return { dayOf, hash, mergeProgress, freeName, copyOfFile, copyOfSpace, baseOf, mergeSpaces };
})();

if (typeof module !== "undefined" && module.exports) module.exports = Sync;
