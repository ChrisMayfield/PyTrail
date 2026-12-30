"""Check that every level can be solved, and that its checks catch a wrong answer.

The Write, Fill, and Arrange solutions are run twice: with real Python here, and with
Skulpt in Node (as the app runs them) when Node is installed. The helpers below
mirror python.js, so that a level is checked the same way in both. The file also
tests build.py (links, trace tables, difficulty, the changelog, released ids, and
the links in the app's pages), python.js (the rule against returning True or False from
an if, spaces in the output, and exit()), and fixes.js (functions that Skulpt pauses).
"""

import contextlib
import copy
import glob
import io
import json
import os
import re
import shutil
import subprocess
import tempfile
from typing import Any

import pytest

import build

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
APP = os.path.join(ROOT, "app")

CHAPTERS = build.load_chapters()
LEVELS = [level for chapter in CHAPTERS for level in chapter["levels"]]
RUNNABLE = [
    level for level in LEVELS
    if level["type"] in ("write", "arrange") or (level["type"] == "fill" and (level["checks"] or "output" in level))
]


def expect(label, actual, expected):
    if type(actual) is type(expected) and actual == expected:
        return
    raise AssertionError(f"{label} should be {build.show_value(expected)}, "
                         f"but it is {build.show_value(actual)}.")


def expect_output(label, expected, out):
    def clean(text):
        return "\n".join(line.rstrip() for line in text.split("\n")).rstrip("\n")

    if clean(out.getvalue()) != clean(expected):
        raise AssertionError(f"{label} should be {expected!r}, but it is {out.getvalue()!r}.")


def strip_code(code):
    return re.sub(r'("""[\s\S]*?"""|\'\'\'[\s\S]*?\'\'\'|"(?:\\.|[^"\\\n])*"|\'(?:\\.|[^\'\\\n])*\')|#[^\n]*',
                  lambda m: '""' if m.group(1) else "", code)


def uses(code, pattern):
    for p in pattern.split("|"):
        if re.fullmatch(r"\w+", p):
            if re.search(rf"\b{p}\b", strip_code(code)):
                return True
        elif p in re.sub(r"#[^\n]*", "", code):
            return True
    return False


INPUT = re.compile(r"^\s*#\s*input:\s?(.*)$")


def run(program, level, inputs=None):
    # Run a program the way the app does, in a folder holding the level's files
    feed = iter(level["input"] if inputs is None else inputs)
    out = io.StringIO()
    space = {"__name__": "__main__", "input": lambda prompt="": print(prompt, end="") or next(feed),
             "expect": expect, "printed": out.getvalue,
             "expect_output": lambda label, expected: expect_output(label, expected, out)}
    folder = tempfile.mkdtemp()
    for name, text in level.get("files", {}).items():
        with open(os.path.join(folder, name), "w") as file:
            file.write(text)
    cwd = os.getcwd()
    try:
        os.chdir(folder)
        with contextlib.redirect_stdout(out):
            exec(program, space)
    finally:
        os.chdir(cwd)
        shutil.rmtree(folder)
    return out.getvalue()


def passes(level, code):
    # None if code passes the level, or else what went wrong
    given = level["given"] + "\n" if level["given"] else ""
    try:
        output = run(given + code, level)
        if "output" in level and output.rstrip() != level["output"].rstrip():
            return f"output {output!r}"
        for template in level["checks"]:
            lines = template.split("\n")
            inputs = [m.group(1) for m in map(INPUT.match, lines) if m]
            if "..." in [line.strip() for line in lines]:
                at = [line.strip() for line in lines].index("...")
                indent = lines[at][:len(lines[at]) - len(lines[at].lstrip())]
                inner = [indent + line if line else line for line in code.split("\n")]
                program = "\n".join(lines[:at] + inner + lines[at + 1:])
            else:
                program = given + code + "\n" + template
            run(program, level, inputs or None)
    except Exception as error:
        return f"{type(error).__name__}: {error}"
    return None


@pytest.mark.parametrize("level", RUNNABLE, ids=lambda level: level["id"])
def test_solution_passes(level):
    assert passes(level, level["solution"]) is None
    for pattern in level.get("require", []):
        assert uses(level["solution"], pattern), f"solution doesn't use {pattern}"
    for pattern in level.get("forbid", []):
        assert not uses(level["solution"], pattern), f"solution uses {pattern}"


@pytest.mark.parametrize("level", RUNNABLE, ids=lambda level: level["id"])
def test_checks_catch_wrong_answers(level):
    assert passes(level, level["starter"] or "pass") is not None
    for code in level.get("wrong", []):
        assert passes(level, code) is not None, f"this ### Wrong answer passes:\n{code}"


@pytest.fixture(scope="module")
def skulpt_results(skulpt):
    result = subprocess.run(["node", os.path.join(HERE, "check_levels.js"), skulpt],
                            input=json.dumps(RUNNABLE), capture_output=True, text=True, check=True,
                            cwd=HERE)
    return json.loads(result.stdout)


@pytest.mark.parametrize("level", RUNNABLE, ids=lambda level: level["id"])
def test_skulpt(level, skulpt_results):
    result = skulpt_results[level["id"]]
    assert result["solution"]["ok"], result["solution"]
    assert not result["empty"]["ok"], "the checks pass an empty answer in Skulpt"
    for code, wrong in zip(level.get("wrong", []), result["wrong"]):
        assert not wrong["ok"], f"this ### Wrong answer passes in Skulpt:\n{code}"


def test_skulpt_error_line(skulpt_results):
    # The third line of the student's code is wrong, after a Given block
    probe = skulpt_results["_probe"]
    assert probe["error"] == "NameError" and probe["line"] == 3, probe


# An if statement that only returns True or False (python.js rejects it in any level), with the line it's on
BOOL_IFS = [
    (2, "def f(n):\n    if n > 0:\n        return True\n    else:\n        return False"),
    (2, "def f(n):\n    if n > 0:\n        return True\n    return False"),
    (2, "def f(n):\n    if n < 0:\n        return False\n    else:\n        return True"),
    (2, "def f(n):\n    if n > 0: return True\n    else: return False"),
    (2, "def f(n):\n    if n > 0: return True\n    return False"),
    (2, "def f(n):\n    return True if n > 0 else False"),
    (3, "def f(n):\n    # check it\n    if n > 0:  # positive\n        return True\n\n    else:\n        return False"),
    # Not that pattern:
    (0, "def f(n):\n    return n > 0"),
    (0, "def f(s):\n    for ch in s:\n        if ch.isdigit():\n            return True\n    return False"),
    (0, "def f(n):\n    if n > 0:\n        print('yes')\n        return True\n    return False"),
    (0, "def f(n):\n    if n > 0:\n        return True\n    return True"),
    (0, "def f(n):\n    if n > 0:\n        return 1\n    else:\n        return 0"),
    (0, "def f(n):\n    if n > 0:\n        return True\n    elif n < -5:\n        return True\n    return False"),
    (0, "x = 'if a: return True'\nprint(x)"),
    (0, "def f(items):\n    if not items:\n        return False\n    return items[0] > 0"),
    # Inside a loop, returning early is the real mistake, which the level's checks explain better:
    (0, "def f(s):\n    for ch in s:\n        if ch.isdigit():\n            return True\n        return False"),
    (0, "def f(s):\n    for ch in s:\n        if ch.isdigit():\n            return True\n        else:\n"
        "            return False"),
    (0, "def f(n):\n    while n > 0:\n        if n == 3:\n            return True\n        else:\n            return False"),
    # ...but a loop earlier in the function doesn't count:
    (4, "def f(s):\n    for ch in s:\n        print(ch)\n    if s:\n        return True\n    return False"),
]


def test_returning_a_condition_with_if_is_caught(node):
    script = ("const Py = require('./python.js');"
              "console.log(JSON.stringify(JSON.parse(require('fs').readFileSync(0, 'utf8')).map(Py.boolIf)));")
    result = subprocess.run(["node", "-e", script], input=json.dumps([code for _, code in BOOL_IFS]),
                            capture_output=True, text=True, check=True, cwd=APP)
    for (line, code), found in zip(BOOL_IFS, json.loads(result.stdout)):
        assert found == line, code


def test_level_links():
    chapters: list[dict[str, Any]] = [
        {"title": "One", "intro": "", "levels": [{"id": "a", "title": "Level A", "formerly": ["old-a"],
                                                  "lesson": build.to_html("x")}]},
        {"title": "Two", "intro": "", "levels": [{"id": "b", "title": "Level B",
                                                  "lesson": build.to_html("See [A](level:a) and [it](level:old-a)."),
                                                  "questions": [{"prompt": build.to_html("[A](level:a)?")}]}]},
    ]
    build.link_levels(chapters)
    link = '<a class="level-link" href="#/level/a" title="Chapter 1: Level A">'
    assert chapters[1]["levels"][0]["lesson"].count(link) == 2
    assert link in chapters[1]["levels"][0]["questions"][0]["prompt"]
    chapters[0]["levels"][0]["lesson"] = build.to_html("[gone](level:nowhere)")
    with pytest.raises(SystemExit, match="no level nowhere"):
        build.link_levels(chapters)


def test_every_level_link_is_resolved():
    with open(os.path.join(APP, "levels.js"), encoding="utf-8") as file:
        assert "level:" not in file.read(), "a [text](level:id) link was left unresolved"


def test_autograder_ignores_lessons_and_solutions():
    # The version (and the autograder's zip) changes only with what the autograder scores
    chapters = copy.deepcopy(CHAPTERS)
    before = build.grader_outline(chapters)
    level = chapters[0]["levels"][0]   # a Write level, so it has a solution to change
    level["lesson"] += "<p>More.</p>"
    level["hint"] = level["solution"] = level["task"] = "changed"
    assert build.grader_outline(chapters) == before
    level["title"] += "!"
    assert build.grader_outline(chapters) != before


def test_wrong_sections_are_read():
    level = build.parse_level(
        "## Count them\nid: count-them\ntype: write\n\nA lesson.\n\n### Task\nCount.\n\n"
        "### Solution\n```python\nn = 1\n```\n\n### Check\n```python\nexpect('n', n, 1)\n```\n\n"
        "### Wrong\n```python\nn = 0\n```\n\n### Wrong\n```python\nn = 2\n```\n\n"
        "### Hint\nOne.\n\n### Toolbox\n```python\nn = 1\n```\nCount.\n", "a test")
    assert level["wrong"] == ["n = 0", "n = 2"]


ARRANGE = """## Add them up
id: add-up
type: arrange

A lesson.

### Task
Add.

### Starter
```python
def add_up(nums):
```

### Solution
```python
def add_up(nums):
    total = 0

    for n in nums:
        total += n
    return total
```

### Extra
```python
total = n
```

### Check
```python
expect("add_up([1, 2])", add_up([1, 2]), 3)
```

### Hint
One.

### Toolbox
Two.
"""


def test_arrange_pieces():
    level = build.parse_level(ARRANGE, "a test")
    right = ["total = 0", "for n in nums:", "total += n", "return total"]
    assert sorted(level["pieces"]) == sorted([*right, "total = n"]) and level["extras"] == 1
    assert [line for line in level["pieces"] if line != "total = n"] != right
    assert build.parse_level(ARRANGE, "a test")["pieces"] == level["pieces"]   # the same in every build
    for old, new, why in [("def add_up(nums):\n```\n\n### Sol", "def add(nums):\n```\n\n### Sol", "begin with"),
                          ("        total += n", "      total += n", "4 spaces"),
                          ("    for n in nums:\n        total += n\n", "", "at least 3"),
                          ("### Check", "### Wrong", "needs a ### Check")]:
        assert old in ARRANGE
        with pytest.raises(SystemExit, match=why):
            build.parse_level(ARRANGE.replace(old, new), "a test")


@pytest.mark.parametrize("level", [v for v in LEVELS if v["type"] == "arrange"], ids=lambda level: level["id"])
def test_arrange_mistakes_can_be_made(level):
    # Each ### Wrong answer uses only the level's lines, and each extra line is in one, so it's really wrong
    fixed = level["starter"].split("\n") if level["starter"] else []
    used = set()
    for code in level.get("wrong", []):
        lines = code.split("\n")
        assert lines[:len(fixed)] == fixed
        left = list(level["pieces"])
        for line in lines[len(fixed):]:
            if line.strip():
                left.remove(line.strip())   # an error if it isn't one of the lines
                used.add(line.strip())
    right = [line.strip() for line in level["solution"].split("\n")]
    assert [p for p in level["pieces"] if p not in right and p not in used] == []


def test_trace_tables():
    code = "n = 20\nhalvings = 0\nwhile n > 1:\n    n = n // 2\n    halvings += 1\nprint(halvings)"
    rows = build.trace_loop(code, ["n", "halvings"], "a test")
    assert [row["values"] for row in rows] == [["20", "0"], ["10", "1"], ["5", "2"], ["2", "3"], ["1", "4"]]
    assert [row["label"] for row in rows][:2] == ["before the loop", "after step 1"]
    # A for loop has no row before the loop, since its variable has no value yet
    rows = build.trace_loop("total = 0\nfor x in [3, 4, 5]:\n    total += x", ["x", "total"], "a test")
    assert [row["values"] for row in rows] == [["3", "3"], ["4", "7"], ["5", "12"]]
    assert [row["label"] for row in rows] == ["after step 1", "after step 2", "after step 3"]
    with pytest.raises(SystemExit, match="needs a while or for loop"):
        build.trace_loop("print(1)", ["x"], "a test")
    with pytest.raises(SystemExit, match="no value before the loop"):
        build.trace_loop("n = 3\nwhile n > 0:\n    k = n\n    n -= 1", ["n", "k"], "a test")
    with pytest.raises(SystemExit, match="rows"):
        build.trace_loop("n = 0\nwhile n < 20:\n    n += 1", ["n"], "a test")


def run_skulpt(skulpt, call, data):
    # The result of a call to one of python.js's functions (Py), which can use the data
    script = ("global.window = global; require(process.argv[1] + '/skulpt.min.js');"
              "require(process.argv[1] + '/skulpt-stdlib.js'); require('./fixes.js'); require('./errors.js'); require('./modules.js');"
              "const Py = require('./python.js');"
              "const data = JSON.parse(require('fs').readFileSync(0, 'utf8'));"
              f"{call}.then(r => process.stdout.write(JSON.stringify(r)));")
    result = subprocess.run(["node", "-e", script, skulpt], input=json.dumps(data),
                            capture_output=True, text=True, check=True, cwd=APP)
    return json.loads(result.stdout)


# Each call runs long enough for Skulpt to pause it more than once (every 100 ms)
SLOW_PROGRAM = """
import time

def wait(result):
    start = time.time()
    while time.time() - start < 0.25:
        pass
    return result

class Slow:
    def __init__(self):
        self.x = wait(1)
        print("made")

print(wait(2), wait(3) + wait(4))
slow = Slow()
print(slow.x, [wait(5)])
"""


def test_slow_functions_keep_their_results(skulpt):
    # Skulpt loses the result of a function it paused, unless fixes.js corrects it (see fixCompiled)
    assert run_skulpt(skulpt, "Py.run(data)", SLOW_PROGRAM) == {"output": "2 7\nmade\n1 [5]\n", "error": None}


@pytest.mark.parametrize("level, code, ok", [
    ({"output": "a\n"}, "import sys\nprint('a')\nsys.exit()\nprint('b')", True),
    ({"output": "a\n"}, "print('b')\nexit()", False),
    # Exiting before the asserts isn't a way to pass them
    ({"checks": ["expect('x', x, 2)"]}, "x = 1\nexit()", False),
])
def test_exit_in_a_level(level, code, ok, skulpt):
    result = run_skulpt(skulpt, "Py.check(...data)", [level, code])
    assert result["ok"] is ok, result
    assert result["output"] == code.split("'")[1] + "\n" if "output" in level else "`exit()`" in result["message"]


@pytest.mark.parametrize("code, start", [
    ("x = [1,\n     2\ny = 3", "SyntaxError on line 1: Python couldn't understand this line."),
    ("x = 1\nif x:\nprint(x)", "IndentationError on line 3: Python couldn't understand this line."),
    ("x = 1\ny = {**{}, 'a': x}", "SyntaxError on line 2: PyTrail can't run '**' inside a dictionary's braces."),
    ("x = {}\nprint(x['a'])", "KeyError on line 2: 'a'"),
    ("def f():\n    return f()\nf()", "RecursionError on line 2: maximum recursion depth exceeded"),
    ("print('a' + 1)", 'TypeError on line 1: can only concatenate str (not "int") to str'),
])
def test_error_in_a_level(code, start, skulpt):
    result = run_skulpt(skulpt, "Py.check(...data)", [{"output": "a\n"}, code])
    assert result["message"].startswith(start)


@pytest.mark.parametrize("given", ["", "a = 1\nb = 2"])
@pytest.mark.parametrize("code, line, hint", [
    ("for x in 'a':\nprint(x)", 2, "Line 1 ends in a colon, so the line after it must be indented more."),
    ("x = 1\nfor x in 'a':", 2, "Line 2 ends in a colon, so the line after it must be indented more."),
    ("if 1:\n    if 2:\n    x = 1", 3, "Line 2 ends in a colon"),
    ("x = 1\n    print(x)", 2, "This line is indented more than the line above it"),
    ("for x in 'a':\n        y = x\n    print(x)", 3, "This line doesn't line up"),
    ("x = 1\nelse:\n    x = 2", 2, "`else` must come right after the block of an `if`"),
    ("if 1:\n    x = 1\nx = 3\nelif 2:\n    x = 2", 4, "`elif` must come right after"),
    ("if 1:\n    x = 1\n    else:\n        x = 2", 3, "`else` must come right after"),
    ("x = 1\nexcept ValueError:\n    x = 2", 2, "`except` must come right after the block of a `try`"),
    ("try:\n    x = 1\nprint(x)", 3, "The block of a `try` must be followed by an `except`"),
    ("def f(x):\n    y = x\nreturn y", 3, "`return` must be indented inside a function."),
    ("if 1:\n    break", 2, "`break` must be indented inside a loop."),
    ("if 1:\n    continue", 2, "`continue` must be indented inside a loop."),
])
def test_syntax_error_in_an_arrange_level(given, code, line, hint, skulpt):
    # The lines have no typing mistakes, so the hint is about where they are
    level = {"type": "arrange", "given": given, "output": "a\n"}
    result = run_skulpt(skulpt, "Py.check(...data)", [level, code])
    assert result["line"] == line and hint in result["message"]


def test_sizes_of_chapters():
    # So that the numbers of a chapter, and its lab, fit on one line in the Levels panel
    labs = {lab["after"] for lab in build.load_labs(CHAPTERS)}
    for chapter in CHAPTERS:
        assert 5 <= len(chapter["levels"]) <= (9 if chapter["id"] in labs else 10), chapter["id"]
    assert sum(len(chapter["levels"]) for chapter in CHAPTERS) <= 200


def test_released_levels_still_exist():
    # build.py records every level id in levels/released.txt; none may vanish without a trace
    assert build.missing_released(CHAPTERS, build.read_released()) == []


def test_a_vanished_level_is_caught():
    released = {"filter-odds": False, "gone-level": False, "old-level": True}
    assert build.missing_released(CHAPTERS, released) == ["gone-level"]


@pytest.mark.parametrize("path", build.PAGES, ids=os.path.basename)
def test_page_links_are_current(path):
    # Run build.py after changing a script or stylesheet in app/, so browsers fetch the new version,
    # and after a release, so the pages have the right version
    with open(path, encoding="utf-8") as file:
        page = file.read()
    assert build.stamped(page) == page, f"{path} has an old link or version; run python build.py"


def test_ids_for_the_autograder():
    # settings.json can name a chapter or a level, so no id can be both
    chapters = [chapter["id"] for chapter in CHAPTERS]
    levels = [i for c in CHAPTERS for level in c["levels"] for i in [level["id"], *level.get("formerly", [])]]
    assert len(set(chapters + levels)) == len(chapters + levels)
    with open(build.GRADING, encoding="utf-8") as file:
        page = file.read()
    assert build.with_ids(page, CHAPTERS) == page, "the ids in docs/grading.md are old; run python build.py"
    with open(build.GRADER, encoding="utf-8") as file:
        outline = json.load(file)
    assert [c["id"] for c in outline["chapters"]] == chapters, "run python build.py"
    assert outline["levels"] == build.grader_outline(CHAPTERS), "run python build.py"


def test_difficulty_rules():
    rate = build.rate
    # Reading levels are beginner or intermediate
    fact = {"prompt": "<p>Which <code>if x:</code> is best?</p>"}
    program = {"prompt": '<p>What happens?</p>\n<pre><code class="language-python">if x &gt; 1:\n    y = 2</code></pre>'}
    assert rate({"type": "choose", "questions": [fact, fact, program]}) == 0
    assert rate({"type": "choose", "questions": [fact, program]}) == 1
    assert rate({"type": "click", "code": "{{x|1}} = {{5|2}}"}) == 0
    assert rate({"type": "click", "code": "if {{x|1}}:\n    print(x)"}) == 1
    assert rate({"type": "click", "code": "try:\n    {{f()|1}}\nexcept ValueError:\n    print(x)"}) == 1
    assert rate({"type": "fill", "code": "x = ___", "solution": "x = 1"}) == 0
    assert rate({"type": "fill", "code": "for ___ in ___:\n    t += ___", "solution": "for n in a:\n    t += n"}) == 1
    assert rate({"type": "predict", "code": "", "items": [{"expr": "1 + 2", "answer": "3"}]}) == 0
    assert rate({"type": "predict", "code": "", "items": [{"expr": "int('x')", "answer": "ValueError"}]}) == 1
    assert rate({"type": "predict", "code": "print(1)\nprint(2)\nprint(3)", "output": "1\n2\n3"}) == 1
    assert rate({"type": "predict", "code": "for i in a:\n    print(i)", "output": "1"}) == 1
    # Arrange levels go up to advanced
    lines = "best = nums[0]\nfor n in nums:\n    if n > best:\n        best = n"
    assert rate({"type": "arrange", "starter": "", "solution": "a = 1\nb = 2\nprint(a + b)"}) == 0
    assert rate({"type": "arrange", "starter": "", "solution": lines}) == 1   # nested, but short
    assert rate({"type": "arrange", "starter": "", "solution": "x = 1\ny = 2\n" + lines}) == 2
    assert rate({"type": "arrange", "starter": "x = 1\ny = 2", "solution": "x = 1\ny = 2\n" + lines}) == 1
    assert rate({"type": "arrange", "starter": "", "solution": "a = [n for n in nums]"}) == 1
    assert rate({"type": "arrange", "starter": "", "solution": "a = 1\n" * 6}) == 1   # long, but no blocks
    deep = "for a in x:\n    for b in y:\n        if a == b:\n            print(a)"
    assert rate({"type": "arrange", "starter": "", "solution": deep}) == 2
    # Write levels go up to expert
    assert rate({"type": "write", "solution": "class A:\n    pass"}) == 1
    assert rate({"type": "write", "solution": "x = 123"}) == 0
    assert rate({"type": "write", "solution": "for n in nums:\n    print(n)"}) == 1
    nested = "for n in nums:\n    if n > 0:\n        count += 1"
    assert rate({"type": "write", "solution": nested}) == 2
    assert rate({"type": "write", "solution": "def f(n):\n    return n and f(n - 1)"}) == 2   # recursive
    elifs = "if x > 2:\n    y = 1\nelif x > 1:\n    y = 2\nelse:\n    y = 3"
    assert rate({"type": "write", "solution": elifs}) == 3   # six lines, though an elif isn't nested
    five = "def f(x):\n    a = 1\n    b = 2\n    c = 3\n    d = 4\n    return x"
    assert rate({"type": "write", "solution": five}) == 1   # the def line doesn't count
    assert rate({"type": "write", "solution": f"def f(x):\n{elifs}", "starter": "def f(x):"}) == 3


def test_difficulty_settings_are_needed():
    ratings = {level["id"]: (build.DIFFICULTY[level["difficulty"]], build.DIFFICULTY[build.rate(level)])
               for chapter in CHAPTERS for level in chapter["levels"]}
    settings = []
    for path in glob.glob(os.path.join(ROOT, "levels", "*.md")):
        with open(path, encoding="utf-8") as file:
            settings += re.findall(r"^id: (\S+)\n(?:\w+: .*\n)*?difficulty: (\w+)$", file.read(), re.M)
    assert settings
    for level_id, setting in settings:
        by_setting, by_rules = ratings[level_id]
        assert setting == by_setting != by_rules, level_id


def test_difficulty_setting():
    level = "## Store a value\nid: store\ntype: choose\ndifficulty: {}\n\n### Task\nT\n\n### Hint\nH\n\n### Toolbox\nB\n\n" \
            "### Question\nQ?\n- [x] yes\n- [ ] no\n"
    assert build.parse_level(level.format("advanced"), "test")["difficulty"] == 2
    assert build.parse_level(level.replace("difficulty: {}\n", ""), "test")["difficulty"] == 0
    with pytest.raises(SystemExit, match="difficulty must be one of"):
        build.parse_level(level.format("hard"), "test")


def test_changelog(tmp_path):
    version, page = build.read_changelog()
    assert re.fullmatch(r"\d+\.\d+\.\d+", version)
    assert "Unreleased" not in page and "Keep a Changelog" not in page
    assert f"<h2>{version} · " in page
    for path in build.PAGES:
        with open(path, encoding="utf-8") as file:
            assert f' data-version="{version}">' in file.read(), "run python build.py"
    wrong = tmp_path / "CHANGELOG.md"
    wrong.write_text("# Changelog\n\n## [1.0.0] - 2026-10-31\n\n## [1.1.0] - 2026-11-01\n", encoding="utf-8")
    with pytest.raises(SystemExit, match="newest to oldest"):
        build.read_changelog(str(wrong))


def python_blocks():
    # Every python block in the levels' Markdown, as (level id, section, code), but not the Code of a
    # Fill or Click level, whose blanks and marks are drawn wider than they are typed
    for name in sorted(os.listdir(os.path.join(ROOT, "levels"))):
        if not name.endswith(".md"):
            continue
        with open(os.path.join(ROOT, "levels", name), encoding="utf-8") as file:
            text = file.read()
        for part in re.split(r"(?m)^(?=## )", text)[1:]:
            level_id = re.findall(r"(?m)^id: (\S+)", part)[0]
            kind = re.findall(r"(?m)^type: (\w+)", part)[0]
            section = "lesson"
            for line_section, code in re.findall(r"(?ms)^### (\w+)$|^```python\n(.*?)^```", part):
                if line_section:
                    section = line_section
                elif not (section == "Code" and kind in ("fill", "click")):
                    yield level_id, section, code


def end_comments(code):
    # The end-of-line comments in code, as {line number: (length of the code before, column)}
    found = {}
    for i, line in enumerate(code.split("\n")):
        match = re.match(r"(\s*[^\s#].*?)\s+# ", line)
        if match and strip_code(line) != line and match.group(1).count('"') % 2 == 0 \
                and match.group(1).count("'") % 2 == 0:
            found[i] = (len(match.group(1)), match.end() - 2)
    return found


@pytest.mark.parametrize("level_id, section, code", list(python_blocks()))
def test_comment_spacing(level_id, section, code):
    # Two spaces before a comment, or, for lines aligned with each other (lines in a row, or lines that
    # share a column), two spaces after the longest of them
    found = end_comments(code)
    for i, (length, column) in found.items():
        assert i + 1 not in found or found[i + 1][1] == column, \
            f"{level_id} ({section}): line {i + 2} doesn't line up its comment with the line above"
        group = [n for n, c in found.values() if c == column]
        assert column == max(group) + 2, \
            f"{level_id} ({section}): the comment on line {i + 1} should be two spaces after the longest line"


def test_end_comments_are_found():
    assert end_comments('x = 1  # one\ny = "a # b"\nz = 22   # two') == {0: (5, 7), 2: (6, 9)}


def shown_code():
    # The Python code that students see with two blank lines between functions: all but the Click levels and toolboxes
    for name in sorted(os.listdir(os.path.join(ROOT, "levels"))):
        if not name.endswith(".md"):
            continue
        with open(os.path.join(ROOT, "levels", name), encoding="utf-8") as file:
            text = file.read()
        for part in re.split(r"(?m)^(?=## )", text)[1:]:
            level_id = re.findall(r"(?m)^id: (\S+)", part)[0]
            section = "lesson"
            for heading, code in re.findall(r"(?ms)^### (\w+)$|^```python\n(.*?)^```", part):
                if heading:
                    section = heading
                elif section not in ("Check", "Toolbox") and not (section == "Code" and "\ntype: click\n" in part):
                    yield level_id, section, code


def test_blank_lines_after_functions():
    # Two, but only one if the code before has a single function, or a single class with one method
    pairs = re.compile(r"(?m)^ +\S.*\n(\n+)(\S.*)")
    wrong = []
    for level_id, section, code in shown_code():
        several = len(re.findall(r"(?m)^ *def ", code)) > 1 or len(re.findall(r"(?m)^(?:def|class) ", code)) > 1
        for match in pairs.finditer(code):
            blank, line = match.groups()
            two = several or re.match(r"def |class |@|if (__name__|___) == ", line)
            after_function = re.search(r"(?m)^(def|class) ", code[:match.start()])
            if after_function and not line.startswith("#") and len(blank) != (2 if two else 1):
                wrong.append(f"{level_id} ({section}): {line}")
    assert not wrong


def test_click_levels_have_single_blank_lines():
    for level in LEVELS:
        assert level["type"] != "click" or "\n\n\n" not in level["code"], level["id"]


def test_patterns_can_have_commas():
    assert build.PATTERN.findall("for, f\"|f', `a, b`") == [("", "for"), ("", "f\"|f'"), ("a, b", "")]


def test_toolboxes_have_single_blank_lines():
    for level in LEVELS:
        assert "\n\n\n" not in level["toolbox"], f"{level['id']}: a double blank line in the toolbox"


@pytest.mark.parametrize("output, passes", [("a\\n   \\n\\n", True), ("a  \\n", True), ("a\\n\\nb\\n", False), (" a\\n", False)])
def test_spaces_in_output(output, passes, skulpt):
    # Both ways to check the output ignore spaces at the ends of lines, and blank lines at the end
    for level in [{"output": "a"}, {"checks": ['expect_output("the output", "a")']}]:
        result = run_skulpt(skulpt, "Py.check(data[0], data[1])", [level, f"print('{output}', end='')"])
        assert result["ok"] == passes, result
