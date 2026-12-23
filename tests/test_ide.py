"""Check that the IDE runs whole programs the way Python does.

Each program below runs in the IDE's session.js, with Skulpt in Node, and most of them
also run in real Python, which must print the same output, write the same files, and
report errors in the same places. The other tests cover what real Python has no
equivalent for: the shell, Stop, and the hints.
"""

import json
import os
import re
import subprocess
import sys

import pytest

HERE = os.path.dirname(os.path.abspath(__file__))

# Programs to compare with real Python: the files (main.py is the one that runs), and what is typed
PROGRAMS = {
    "input": ({"main.py": 'name = input("Name? ")\nn = int(input("Age? "))\nprint("Hi", name, n + 1)\n'},
              ["Ada", "36"]),
    "imports": ({
        "main.py": "import helper\nfrom helper import double as d\nprint(helper.SIZE, d(4), __name__)\n",
        "helper.py": 'SIZE = 3\n\ndef double(n):\n    return n * 2\n\nprint("in", __name__)\n'
                     'if __name__ == "__main__":\n    print("not printed")\n',
    }, []),
    "own module hides the library's": ({"main.py": "import random\nprint(random.pick())\n",
                                        "random.py": "def pick():\n    return 4\n"}, []),
    "files": ({
        "main.py": 'with open("names.txt") as file:\n    names = [line.strip() for line in file]\n'
                   'with open("out.txt", "w") as file:\n    file.write(str(len(names)) + "\\n")\n'
                   '    file.writelines(["a\\n", "b\\n"])\n'
                   'with open("out.txt", "a") as file:\n    file.write("end")\n'
                   'print(names, open("out.txt").read())\nopen("empty.txt", "w").close()\n',
        "names.txt": "Ada\nBo\n",
    }, []),
    "files in an imported module": ({
        "main.py": "import helper\nprint(helper.load())\n",
        "helper.py": 'def load():\n    try:\n        return open("no.txt").read()\n'
                     '    except FileNotFoundError:\n        return "missing"\n',
    }, []),
    "closed file": ({"main.py": 'file = open("a.txt", "w")\nfile.close()\ntry:\n    file.write("x")\n'
                                "except ValueError as error:\n    print(error)\n"}, []),
    "OSError": ({"main.py": 'try:\n    open("no.txt")\nexcept OSError as error:\n    print("caught", error)\n'}, []),
    "annotations": ({"main.py": "counts: dict[str, int] = {}\nnums: list[int] = [1]\n"
                                "pairs: list[tuple[int, str]] = []\n"
                                'counts["a"] = nums[0]\nprint(counts, nums, pairs)\n'}, []),
    "sys.exit": ({"main.py": 'import sys\nprint("before")\nsys.exit()\nprint("after")\n'}, []),
    "exit in a function": ({"main.py": 'def stop():\n    exit()\n\nstop()\nprint("after")\n'}, []),
    "class": ({"main.py": "class Dog:\n    def __init__(self, name):\n        self.name = name\n\n"
                          '    def __str__(self):\n        return f"Dog {self.name}"\n\n'
                          'dogs = [Dog(input()), Dog("Rex")]\nfor dog in dogs:\n    print(dog)\n'}, ["Indy"]),
    "comprehensions": ({"main.py": """
i = 5
nums = [3, 4]
print([i for i in nums], {i for i in nums}, {i: i * 2 for i in nums}, i)
print([i + j for i in nums for j in range(i) if i > j > 1], sum(i for i in nums), i)
print([[i * j for i in nums] for j in nums], [i for i in [i, i + 1]], i)
print([(lambda i: i + 1)(i) for i in nums], [(lambda n, k=i: n + i + k)(1) for i in nums])
print([sum(i for i in range(i)) for i in nums], [f"{i}{n}" for i, (n, _) in enumerate(["ab", "cd"])])
print([c.upper() for c in "ab" if c], [d["k"] for d in [{"k": i}]], [i for i in nums if i in [i for i in nums]])
print([name for name in "ab"], [abs(x) for x in map(lambda i: -i, nums)])


def f(n):
    result = [n for n in range(n)]
    return n, result


class A:
    x = [x for x in nums]


print(f(3), A.x)
try:
    [unused for unused in nums]
    print(unused)
except NameError as error:
    print(error)
"""}, []),
    "slow": ({"main.py": "def total(n):\n    t = 0\n    for i in range(n):\n        t += i\n    return t\n\n"
                         "print(total(800000), total(3))\n"}, []),
}

# Programs that crash, to compare the error and the traceback with real Python's
CRASHES = {
    "in functions": {"main.py": "def a():\n    b(0)\n\ndef b(n):\n    return 1 / n\n\na()\n"},
    "in an imported file": {"main.py": "import helper\n\nhelper.f([])\n",
                            "helper.py": "# A comment\ndef f(nums):\n    return nums[0]\n"},
    "while importing": {"main.py": "x = 1\nimport helper\n", "helper.py": "y = z\n"},
    "KeyError": {"main.py": 'd = {}\nprint(d["a"])\n'},
    "own exception": {"main.py": "class Oops(Exception):\n    pass\n\nraise Oops('no', 2)\n"},
    "no message": {"main.py": "raise ValueError\n"},
    "missing file": {"main.py": 'open("no.txt")\n'},
    "assert": {"main.py": "x = 1\nassert x == 2\n"},
    "assert message": {"main.py": 'assert 1 == 2, "not equal"\n'},
}

SETUP = "x = 5\n\ndef double(n):\n    return n * 2\n\ndef get_x():\n    return x\n"
SCENARIOS = {
    "shell": {
        "files": {"main.py": SETUP},
        "steps": [["run", "main.py"], ["shell", "double(x)"], ["shell", "x = 8"], ["shell", "get_x()"],
                  ["shell", "def triple(n):\n    return n * 3"], ["shell", "triple(x)"], ["shell", "None"],
                  ["shell", 'print("hi")'], ["shell", '"a" + "b"  # a comment'], ["shell", "# a comment"],
                  ["shell", ""], ["shell", "for i in range(2):\n    print(i)"], ["shell", "import math"],
                  ["shell", "math.floor(2.5)"], ["shell", "[1,\n 2]"]],
    },
    "shell first": {"steps": [["shell", "y = 2"], ["shell", "y"], ["shell", "__name__"]]},
    "shell errors": {
        "files": {"main.py": "def f(n):\n    return 1 / n\n"},
        "steps": [["run", "main.py"], ["shell", "f(0)"], ["shell", "x ="], ["shell", "def g():\n    return nope"],
                  ["shell", "1"], ["shell", "g()"]],
    },
    "shell input": {"inputs": ["7"], "steps": [["shell", 'n = int(input("n? "))'], ["shell", "n + 1"]]},
    "after a crash": {
        "files": {"main.py": "a = 1\nb = a / 0\nc = 3\n"},
        "steps": [["run", "main.py"], ["shell", "a"], ["shell", "c"]],
    },
    "run starts over": {
        "files": {"main.py": "a = 1\n", "other.py": "b = 2\n"},
        "steps": [["run", "main.py"], ["run", "other.py"], ["shell", "a"], ["shell", "b"]],
    },
    "stop a loop": {
        "files": {"main.py": "n = 0\nwhile True:\n    try:\n        n += 1\n    except:\n        pass\n"},
        "steps": [["run", "main.py", 250], ["shell", "n > 0"]],
    },
    "stop a loop in a function": {
        "files": {"main.py": "def f():\n    while True:\n        pass\n\nf()\n"},
        "steps": [["run", "main.py", 250], ["shell", "1 + 1"]],
    },
    "stop input": {
        "files": {"main.py": 'print("start")\nx = input()\nprint("after")\n'},
        "steps": [["run", "main.py", 50], ["shell", "1 + 1"]],
    },
    "stop sleep": {
        "files": {"main.py": 'import time\ntime.sleep(0.3)\nprint("after")\n'},
        # The shell command lasts past the end of the sleep, which must not wake the stopped program
        "steps": [["run", "main.py", 50], ["shell", "import time\ntime.sleep(0.5)"], ["shell", "1 + 1"]],
    },
    "loop that can't pause": {
        "files": {"main.py": "class A:\n    def __str__(self):\n        while True:\n            pass\n\nprint(A())\n"},
        "steps": [["run", "main.py"]],
    },
    "recursion": {
        "files": {"main.py": "def f(n):\n    return f(n + 1)\n\nf(0)\n"},
        "steps": [["run", "main.py"], ["shell", "1 + 1"]],
    },
    "syntax error": {"files": {"main.py": "x = 1\nif x\n    print(x)\n"}, "steps": [["run", "main.py"]]},
    "syntax error in an import": {"files": {"main.py": "import helper\n", "helper.py": "\ndef f(:\n"},
                                  "steps": [["run", "main.py"]]},
    "nonlocal": {
        "files": {"main.py": "def f():\n    n = 1\n    def g():\n        nonlocal n\n        n = 2\n    g()\n"},
        "steps": [["run", "main.py"]],
    },
    "globals": {
        "files": {
            "main.py": """
import math
import random as r
from math import sqrt, floor as down
from helper import (SIZE,  # a comment
                    go)
from math import pi
from helper import *

pi = 3
name = "Ada"
scores = [90, (1,), {"a": 2.5}]


class Dog:
    def __init__(self, age):
        self.age = age

    def __repr__(self):
        print("not shown")
        return f"Dog({self.age})"


class Bad:
    def __repr__(self):
        return 1 / 0


class Slow:
    def __repr__(self):
        while True:
            pass


def add(a, b=2):
    local = a + b
    return local


def many(name, *args, key=1, **kwargs):
    pass


def nothing():
    pass


rex = Dog(3)
bad = Bad()
slow = Slow()
square = lambda x: x * x
kind = int
none = None
big = list(range(100000))
text = "x" * 100000
table = {i: i for i in range(1000)}
loop = [1]
loop.append(loop)
squares = [n * n for n in range(3)]
""",
            "helper.py": "SIZE = 7\nextra = 8\n\ndef go(z):\n    return z\n",
        },
        "steps": [["globals"], ["run", "main.py"], ["globals"], ["shell", "new = 1"], ["shell", "from math import cos"],
                  ["shell", "del rex"], ["globals"]],
    },
    "globals after a crash": {"files": {"main.py": "a = 1\nb = a / 0\n"}, "steps": [["run", "main.py"], ["globals"]]},
    "missing module": {"files": {"main.py": "import numpy\n"}, "steps": [["run", "main.py"]]},
    "exit message": {"files": {"main.py": 'import sys\nsys.exit("bye")\n'}, "steps": [["run", "main.py"]]},
}


@pytest.fixture(scope="module")
def results(skulpt):
    scenarios = dict(SCENARIOS)
    for name, (files, inputs) in PROGRAMS.items():
        scenarios["program:" + name] = {"files": files, "inputs": inputs, "steps": [["run", "main.py"]]}
    for name, files in CRASHES.items():
        scenarios["crash:" + name] = {"files": files, "steps": [["run", "main.py"]]}
    result = subprocess.run(["node", os.path.join(HERE, "check_ide.js"), skulpt], input=json.dumps(scenarios),
                            capture_output=True, text=True, cwd=HERE, timeout=20)
    assert result.returncode == 0, result.stderr
    return json.loads(result.stdout)


def run_python(folder, files, inputs=()):
    # The result of running main.py in real Python, and the files in the folder afterward
    for name, text in files.items():
        (folder / name).write_text(text, encoding="utf-8")
    result = subprocess.run([sys.executable, "-B", "main.py"], input="".join(line + "\n" for line in inputs),
                            capture_output=True, text=True, cwd=folder)
    return result, {path.name: path.read_text(encoding="utf-8") for path in folder.iterdir()}


def outputs(results, name):
    return [step["output"] for step in results[name]["results"]]


@pytest.mark.parametrize("name", PROGRAMS)
def test_program_matches_python(name, results, tmp_path):
    files, inputs = PROGRAMS[name]
    python, python_files = run_python(tmp_path, files, inputs)
    assert python.returncode == 0, python.stderr
    ran = results["program:" + name]
    assert ran["results"] == [{"status": "ok", "error": None, "output": python.stdout}]
    assert ran["files"] == python_files
    assert set(ran["written"]) == {file for file in python_files if python_files[file] != files.get(file)}


@pytest.mark.parametrize("name", CRASHES)
def test_crash_matches_python(name, results, tmp_path):
    python, _ = run_python(tmp_path, CRASHES[name])
    lines = python.stderr.rstrip().split("\n")
    where = [[os.path.basename(file), int(line)] for file, line in re.findall(r'File "([^<"]+)", line (\d+)', python.stderr)]
    result = results["crash:" + name]["results"][0]
    error = result["error"]
    assert result["status"] == "error"
    assert [[frame["file"], frame["line"]] for frame in error["frames"]] == where
    last = error["name"] + (": " + error["message"] if error["message"] else "")
    assert last == lines[-1].removeprefix("__main__.")
    assert all(frame["text"] for frame in error["frames"])


def test_shell_shares_the_program(results):
    assert outputs(results, "shell") == [
        "", "10\n", "", "8\n", "", "24\n", "", "hi\n", "'ab'\n", "", "", "0\n1\n", "", "2\n", "[1, 2]\n"]
    assert all(step["status"] == "ok" for step in results["shell"]["results"])
    assert outputs(results, "shell first") == ["", "2\n", "'__main__'\n"]
    assert outputs(results, "shell input") == ["n? ", "8\n"]


def test_shell_errors(results):
    _, divide, syntax, _, one, name = results["shell errors"]["results"]
    assert divide["error"]["frames"] == [{"file": None, "line": 1, "text": "f(0)"},
                                         {"file": "main.py", "line": 2, "text": "return 1 / n"}]
    assert syntax["error"]["name"] == "SyntaxError"
    assert one["output"] == "1\n"
    # The frame inside g shows the code of the earlier command that defined it
    assert name["error"]["frames"] == [{"file": None, "line": 1, "text": "g()"}, {"file": None, "line": 2, "text": "return nope"}]


def test_variables_after_a_crash(results):
    crash, a, c = results["after a crash"]["results"]
    assert crash["error"]["name"] == "ZeroDivisionError"
    assert a["output"] == "1\n"
    assert c["error"]["message"] == "name 'c' is not defined"


def test_run_starts_over(results):
    _, _, a, b = results["run starts over"]["results"]
    assert a["error"]["name"] == "NameError"
    assert b["output"] == "2\n"


@pytest.mark.parametrize("name, expected", [
    ("stop a loop", ["", "True\n"]),
    ("stop a loop in a function", ["", "2\n"]),
    ("stop input", ["start\n", "2\n"]),
    ("stop sleep", ["", "", "2\n"]),
])
def test_stop(name, expected, results):
    first, *rest = results[name]["results"]
    assert first["status"] == "stopped"
    assert all(step["status"] == "ok" for step in rest)
    assert outputs(results, name) == expected


def test_hints(results):
    def error(name):
        return results[name]["results"][0]["error"]

    assert "Stop can't reach it" in error("loop that can't pause")["hint"]
    syntax = error("syntax error")
    assert syntax["message"] == "invalid syntax"
    assert syntax["frames"] == [{"file": "main.py", "line": 2, "text": "if x"}]
    assert "missing colon" in syntax["hint"]
    assert [f["file"] for f in error("syntax error in an import")["frames"]] == ["main.py", "helper.py"]
    assert error("nonlocal")["hint"] == "PyTrail can't run this part of Python."
    assert "only some of Python's modules" in error("missing module")["hint"]
    assert "`z`" in results["crash:while importing"]["results"][0]["error"]["hint"]


def test_globals(results):
    before, run, found, _, _, _, later = results["globals"]["results"]
    assert run["status"] == "ok", run
    assert run["output"] == found["output"] == ""
    assert "variables" not in before
    values = {v["name"]: v["value"] for v in found["variables"]}
    assert list(values) == ["pi", "name", "scores", "rex", "bad", "slow", "kind", "none", "big", "text", "table", "loop",
                            "squares"]
    assert values["pi"] == "3"
    assert values["name"] == "'Ada'"
    assert values["scores"] == "[90, (1,), {'a': 2.5}]"
    assert values["rex"] == "Dog(3)"
    assert values["bad"] == "<Bad object>"
    assert values["slow"] == "<Slow object>"
    assert values["kind"] == "<class 'int'>"
    assert values["none"] == "None"
    assert values["table"] == "{… 1000 items …}"
    assert values["loop"].startswith("[1, [1, [1, ")
    assert values["squares"] == "[0, 1, 4]"
    assert values["big"].startswith("[0, 1, 2, ")
    assert len(values["big"]) == len(values["text"]) == 201   # with the ellipsis
    assert {v["name"]: v["type"] for v in found["variables"]}["rex"] == "Dog"
    assert found["functions"] == [{"name": "add", "params": "a, b"}, {"name": "many", "params": "name, *args, key, **kwargs"},
                                  {"name": "nothing", "params": ""}, {"name": "square", "params": "x"}]
    assert found["classes"] == [{"name": "Dog"}, {"name": "Bad"}, {"name": "Slow"}]
    assert found["imported"] == [
        {"name": "math", "note": ""}, {"name": "r", "note": "random"}, {"name": "sqrt", "note": "from math"},
        {"name": "down", "note": "from math"}, {"name": "SIZE", "note": "from helper"}, {"name": "go", "note": "from helper"},
        {"name": "extra", "note": "from helper"}]
    assert later["variables"][-1] == {"name": "new", "value": "1", "type": "int"}
    assert "rex" not in [v["name"] for v in later["variables"]]
    assert later["imported"][-1] == {"name": "cos", "note": "from math"}
    assert [v["name"] for v in results["globals after a crash"]["results"][1]["variables"]] == ["a"]


def test_long_traceback_is_shortened(results):
    crash, after = results["recursion"]["results"]
    assert crash["error"]["name"] == "RecursionError"
    frames = crash["error"]["frames"]
    assert len(frames) == 11
    assert frames[5]["omitted"] > 100
    assert after["output"] == "2\n"


def test_exit_message(results):
    assert results["exit message"]["results"] == [{"status": "ok", "error": None, "output": "bye\n"}]
