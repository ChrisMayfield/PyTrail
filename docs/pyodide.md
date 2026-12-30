# PyTrail: Skulpt or Pyodide

[Pyodide](https://pyodide.org/) is real Python (CPython), compiled to run in a browser.
We considered replacing Skulpt with it on 2026-12-27, when version 1.7 was finished, because of how much code it takes to make Skulpt match Python.

**Decision:** stay with Skulpt, because of Pyodide's download and its first start.
Pyodide was better at nearly everything else, so this page keeps what we learned, for the next time the question comes up.
The numbers will go out of date.

## When to look again

- Pyodide's download is much smaller, or it starts much faster on a slow computer.
- Saved snapshots (see [Speed](#download-and-speed)) become a supported feature of Pyodide.
- The course needs something that Skulpt can't do, such as `match`.
- The computer quizzes on Canvas stop using Skulpt.

## What we compared

Pyodide 314.0.8 (Python 3.14), and Skulpt 1.2.0 with and without the fixes in 1.7.
The two alternatives were the newest Skulpt, built from its repository (commit `714db3d`, 2026-12-10), and MicroPython 1.29.0.
These were throwaway scripts, not a working version of PyTrail.

### Correctness

These are from `tests/test_ide.py`.
Pyodide and MicroPython ran with none of our fixes or modules.

| | Pyodide | Skulpt 1.7 | Skulpt, no fixes | Newest Skulpt, no fixes | MicroPython |
| --- | --- | --- | --- | --- | --- |
| Programs that match Python (`PROGRAMS`) | 33 of 40 | 40 | 16 | 19 | 7 |
| Messages for syntax errors (`MISTAKES`) | 259 of 259 | 259 | 4 | 4 | 70 |
| Syntax that Skulpt can't run (`UNSUPPORTED`) | 22 of 22 | 0 | 2 | 7 | 14 |

- **The tests favor Pyodide,** since many were written because Skulpt failed them.
- **The columns aren't quite equal.** "Skulpt, no fixes" still had `modules.js`, and the newest Skulpt had only our file, test, and `pytest` modules, since its own have changed.
  MicroPython was compared by message only, not by line.
- **Pyodide's 7 differences:** two are `Errno 44` instead of `Errno 2` for a missing file (as was the only difference in 17 crashes), one is the last digit of a power, and one is `random.seed(3.5)`.
  Seeds that are integers or strings match.
  The other three seem to be mistakes in the test script, but that wasn't confirmed: `help()`, a student's own `random.py`, and where a `SyntaxWarning` is printed.
- **Levels:** 75 of the 76 that run code passed, and their wrong answers failed.
  `write-assert` needs `pytest`, which is a separate download.

### Download and speed

Skulpt is about 0.25 MB, including our code.
Pyodide is 6.2 MB: 3.4 for Python, 2.5 for its library, and 0.3 for the rest.

These are the seconds until Python is ready, in Chrome on a desktop computer.
The slower rows used Chrome's settings to imitate a slow processor and network, not real devices.

| | Skulpt | Pyodide | Pyodide with a snapshot |
| --- | --- | --- | --- |
| First visit, full speed | 0.2 | 2.4 | |
| First visit, 4x slower, 10 Mbps | 0.6 | 13 | |
| First visit, 6x slower, 3 Mbps | 1.7 | 29 | |
| Later visits, full speed | under 0.1 | 1.8 | 0.3 |
| Later visits, 4x slower | 0.1 | 7.3 | 0.7 |
| Later visits, 6x slower | 0.1 | 11 | 1.0 |

A snapshot is a copy of Pyodide's memory after it starts (30 MB, kept in the browser's cache), which the next visit loads instead of starting over.
It uses `_makeSnapshot` and `_loadSnapshot`, which are experimental.
It doesn't help the first visit.
Python could load while the student reads, since about half of the levels never run it.

Once it's ready, Pyodide is faster.
In milliseconds:

| | Skulpt | Pyodide |
| --- | --- | --- |
| A loop of 1,000,000 | 329 | 251 |
| Primes to 20,000 | 252 | 39 |
| `fib(22)`, recursively | 50 | 6 |
| A string of 20,000, one character at a time | 213 | 14 |
| A dictionary of 50,000 | 77 | 19 |

### Maintenance

- **Less code:** `fixes.js`, `errors.js`, and most of `modules.js` would go, about 2,300 of the 2,800 lines that they had in 1.7 (an estimate).
  `session.js` and part of `python.js` would be rewritten.
  We would still need `_check`, the test runner, and either `pytest` or our small version of it.
- **New versions of Python** would mostly need a new version of Pyodide and a run of the tests.
- **Skulpt 1.2.0 is hard to leave.** Our fixes change its internals, and `modules.js` crashes when it loads with the newest Skulpt.
  That Skulpt had about 55 pull requests merged in 2026 (Ex: `nonlocal` and `dataclasses`), but nothing has been released on npm since 2022, and most of the gaps are still there.
- **The tests would carry over,** since they compare PyTrail with real Python.

## Stop and input()

The [first plan](../plans/plan01.md) rejected Pyodide because it couldn't stop an infinite loop without reloading.
That's no longer true.
JavaScript Promise Integration (JSPI) lets Python wait for JavaScript, with no web worker and none of the special headers that GitHub Pages can't send.
It's reported to be in [Chrome 137 and Firefox 153](https://wasm-bindgen.github.io/wasm-bindgen/reference/jspi.html), and [Safari 27](https://github.com/web-platform-dx/developer-signals/issues/521), from September 2026.

This worked in Node.
Pyodide checks its "interrupt buffer" as a program runs, to see whether Ctrl+C was pressed.
Ours says yes every 100 ms, and the handler pauses to let the page respond, and then continues unless the student has clicked Stop:

```js
let last = performance.now(), running = true, stopped = false;   // set running to false when the program ends
py.setInterruptBuffer({
  get 0() {
    if (!running || performance.now() - last < 100) return 0;
    last = performance.now();
    return 2;   // SIGINT
  },
  set 0(value) {},
});
globalThis.pause = () => new Promise(resolve => setTimeout(() => resolve(stopped), 0));
```

```python
import signal
import js
from pyodide.ffi import run_sync

class Stopped(BaseException):   # KeyboardInterrupt also ends Pyodide's event loop
    pass

def handler(number, frame):
    if run_sync(js.pause()):
        raise Stopped

signal.signal(signal.SIGINT, handler)
```

- Run the program with `runPythonAsync()`.
  `input()` is another `run_sync()`, of a promise for what the student types.
- Stop kept the program's variables, and the pauses didn't noticeably slow it down.
- `input()` also worked in `__str__` and in a sort key, where Skulpt can't pause.
  (Since 1.10, it can in `__str__`, except for the values in a list.)
- A browser without JSPI couldn't do this in the IDE.
  The levels should still work, since their input is known in advance, but we didn't try it.

## Alternatives

- **MicroPython** is small (0.2 MB), but it's a different Python: no `statistics`, `csv`, or `typing`, and other error messages.
- **Brython** wasn't tested.
  It's about 0.2 MB, or 1 MB with its library.
- **Pyodide in the IDE and Skulpt in the levels** would mean maintaining both, and students would see two Pythons.

## Before switching

1. Time the first visit on a real Chromebook and an older phone, on campus Wi-Fi.
2. Find out which browsers students use, especially on older iPads and iPhones.
3. Decide whether it matters that code could work in PyTrail but not on a quiz that uses Skulpt.
4. Try Stop and `input()` in each browser, not only in Node.
