#!/usr/bin/env python3
"""Build PyTrail's levels.js and labs.js, and the autograder's levels.json, from the Markdown files.

Each chapter is one Markdown file. Its front matter names the chapter, and each level is a
"## Title" section. The build computes the answers to Predict levels and trace tables with real
Python, so they can't contain typos, rates each level's difficulty, resolves links between levels,
records new level ids in levels/released.txt, and stamps each file's hash into its links in
the pages. Each lab is a folder in labs/ (see docs/labs.md).

Run "python build.py" after editing a chapter, a lab, the changelog, or the app, and "pytest"
to check that every model solution passes its own checks.
"""

import ast
import contextlib
import hashlib
import html
import io
import json
import os
import re
import sys
import tempfile

import markdown

HERE = os.path.dirname(os.path.abspath(__file__))
LEVELS = os.path.join(HERE, "levels")
APP = os.path.join(HERE, "app")                          # the folder published as the website
OUTPUT = os.path.join(APP, "levels.js")
LABS = os.path.join(HERE, "labs")
LABS_OUTPUT = os.path.join(APP, "labs.js")
GRADER = os.path.join(HERE, "grader", "levels.json")     # the levels the autograder scores
GRADING = os.path.join(HERE, "docs", "grading.md")       # has a list of the ids, for teachers
RELEASED = os.path.join(LEVELS, "released.txt")          # every level id ever built
# The pages that link to the app's files
PAGES = [os.path.join(APP, name) for name in ("index.html", "ide.html", "privacy.html")]
STAMPED = ("style.css", "ide.css", "levels.js", "labs.js", "fixes.js", "errors.js", "modules.js",
           "python.js", "session.js", "common.js", "storage.js", "sync.js", "google.js", "app.js",
           "ide.js", "goatcounter.js")
CHANGELOG = os.path.join(HERE, "CHANGELOG.md")
# A release's heading in the changelog, such as ## [1.4.0] - 2026-11-07
RELEASE = re.compile(r"^## \[(\d+\.\d+\.\d+)\] - (\d{4})-(\d{2})-(\d{2})$", re.M)
MONTHS = ("January", "February", "March", "April", "May", "June", "July", "August", "September",
          "October", "November", "December")
ID = re.compile(r"[a-z0-9]+(-[a-z0-9]+)*")
# An item of require: or forbid: (backticks can hold a comma)
PATTERN = re.compile(r"`([^`]+)`|([^\s,`][^,`]*)")

TYPES = ("write", "predict", "click", "choose", "fill", "arrange")
SECTIONS = (
    "Task", "Given", "Starter", "Input", "Output", "Check", "Solution", "Hint",
    "Code", "Items", "Table", "Step", "Question", "Toolbox", "Terms", "Files", "Wrong", "Extra",
)
REPEATABLE = ("Check", "Step", "Question", "Wrong")  # sections a level may have more than once

FENCE = re.compile(r"^```(\w*)[^\n]*\n(.*?)^```\s*$", re.M | re.S)
MARK = re.compile(r"\{\{(.+?)\|([\d,]+)\}\}")  # {{text|1,2}} in a Click level's code
BLANK = "___"  # a blank in a Fill level's code
MAX_TRACE_ROWS = 8  # more than this is too much typing on a phone
DIFFICULTY = ("beginner", "intermediate", "advanced", "expert")   # shown as 🟢, 🟦, ◆, and ◆◆
TYPED = re.compile(r"\[\[(.*)\]\]$", re.M)  # input that ends a line of a ```shell block in a lab
SHELL_BLOCK = re.compile(r'<pre><code class="language-shell">(.*?)</code></pre>', re.S)
LEVEL_LINK = re.compile(r'<a href="level:([\w-]+)">')  # [text](level:id) in Markdown, after to_html


def to_html(text):
    """Convert a Markdown fragment to HTML.

    Args:
        text (str): Markdown source.

    Returns:
        str: The HTML, with fenced code blocks left for the app to highlight, and links to other
            sites opening in a new tab.
    """
    page = markdown.markdown(text.strip(), extensions=["fenced_code", "tables"])
    return page.replace('<a href="http', '<a target="_blank" rel="noopener" href="http')


def split_outside_fences(text, prefix):
    """Split text at lines that start with prefix, ignoring lines in code blocks.

    Args:
        text (str): Markdown source.
        prefix (str): Heading marker such as "## ".

    Returns:
        list: The text before the first heading, then one string per heading
            (beginning with the heading line).
    """
    parts: list[list[str]] = [[]]
    fenced = False
    for line in text.split("\n"):
        if line.startswith("```"):
            fenced = not fenced
        if not fenced and line.startswith(prefix):
            parts.append([])
        parts[-1].append(line)
    return ["\n".join(p) for p in parts]


def code_block(text, where):
    """Return the contents of the first fenced code block in text.

    Args:
        text (str): Markdown source of one section.
        where (str): Description of the section, for error messages.

    Returns:
        str: The code, without the fences or the final newline.
    """
    match = FENCE.search(text)
    if not match:
        sys.exit(f"{where}: expected a ``` code block")
    return match.group(2).rstrip("\n")


def parse_meta(lines, where):
    """Read the "key: value" lines at the top of a level or chapter.

    Args:
        lines (list): Lines of text, starting right after the heading.
        where (str): Description of the place, for error messages.

    Returns:
        tuple: The dictionary of settings, and the remaining lines.
    """
    meta = {}
    i = 0
    while i < len(lines) and re.match(r"^[a-z_]+: ", lines[i]):
        key, value = lines[i].split(": ", 1)
        meta[key] = value.strip()
        i += 1
    if not meta:
        sys.exit(f"{where}: expected id: and type: lines under the heading")
    return meta, lines[i:]


def read_front_matter(path, where):
    """Read a Markdown file that begins with "key: value" lines between --- lines.

    Args:
        path (str): Path of the file.
        where (str): What to call it in error messages.

    Returns:
        tuple: The metadata dictionary, and the text after it.
    """
    with open(path, encoding="utf-8") as file:
        match = re.fullmatch(r"---\n(.*?)\n---\n(.*)", file.read(), re.S)
    if not match:
        sys.exit(f"{where}: expected front matter between --- lines")
    meta, _ = parse_meta(match.group(1).split("\n"), where)
    return meta, match.group(2)


def parse_checklist(text, where):
    """Split a Choose question into its prompt and its options.

    Args:
        text (str): Markdown with the prompt, then "- [x]" and "- [ ]" items.
        where (str): Description of the question, for error messages.

    Returns:
        dict: The prompt as HTML, the options as HTML, and the correct index.
    """
    prompt: list[str] = []
    options: list[str] = []
    answer: int | None = None
    for line in text.split("\n"):
        match = re.match(r"^- \[([ x])\] (.*)$", line)
        if match:
            if match.group(1) == "x":
                if answer is not None:
                    sys.exit(f"{where}: more than one option is marked [x]")
                answer = len(options)
            options.append(markdown.markdown(match.group(2)).removeprefix("<p>").removesuffix("</p>"))
        elif options:
            sys.exit(f"{where}: text after the options: {line!r}")
        else:
            prompt.append(line)
    if answer is None or len(options) < 2:
        sys.exit(f"{where}: needs two or more options with exactly one marked [x]")
    return {"prompt": to_html("\n".join(prompt)), "options": options, "answer": answer}


def run_code(code):
    """Run code with real Python and capture what it prints.

    Args:
        code (str): The program to run, as the file "<level>" (which trace_loop looks for).

    Returns:
        tuple: The printed output and the namespace the code ran in.
    """
    space = {"__name__": "__main__"}
    out = io.StringIO()
    # In a scratch folder, in case the code writes files
    with tempfile.TemporaryDirectory() as folder, contextlib.chdir(folder):
        with contextlib.redirect_stdout(out):
            exec(compile(code, "<level>", "exec"), space)
    return out.getvalue(), space


def show_value(value):
    """Write a value as Python's repr would, but with strings in double quotes.

    Python shows a string in single quotes, unless it holds a single quote. Answers and trace
    tables use double quotes instead, as the levels' code does, unless the string holds a double
    quote.

    Args:
        value: Any value.

    Returns:
        str: Its repr, with double quotes on strings.
    """
    if isinstance(value, str):
        text = repr(value)
        return text if '"' in value else '"' + text[1:-1] + '"'
    if isinstance(value, list):
        return "[" + ", ".join(show_value(v) for v in value) + "]"
    if isinstance(value, tuple):
        inside = ", ".join(show_value(v) for v in value)
        return "(" + inside + ("," if len(value) == 1 else "") + ")"
    if isinstance(value, set) and value:
        return "{" + ", ".join(show_value(v) for v in value) + "}"
    if isinstance(value, dict):
        return "{" + ", ".join(f"{show_value(k)}: {show_value(v)}" for k, v in value.items()) + "}"
    return repr(value)


def trace_loop(code, names, where):
    """Trace the first while or for loop in some code (one that isn't indented), for a trace table.

    Each time the loop's first line is reached, the values of the variables are recorded, the way
    Python shows them. For a while loop, that is before the loop and after each step. For a for
    loop, the first time is before the loop variable has a value, so the rows start after step 1.

    Args:
        code (str): The level's code.
        names (list): The variables to trace.
        where (str): The level, for error messages.

    Returns:
        list: One row per step, as {"label", "values"}.
    """
    lines = code.split("\n")
    loop = next((i for i, line in enumerate(lines) if re.match(r"(while|for)\b", line)), None)
    if loop is None:
        sys.exit(f"{where}: a ### Table needs a while or for loop in the ### Code, not indented")
    is_for = lines[loop].startswith("for")
    rows = []

    def tracer(frame, event, arg):
        if frame.f_code.co_filename != "<level>":
            return None
        if event == "line" and frame.f_lineno == loop + 1:
            values = frame.f_locals
            rows.append({name: show_value(values[name]) for name in names if name in values})
        return tracer

    sys.settrace(tracer)
    try:
        run_code(code)
    finally:
        sys.settrace(None)
    if is_for:
        rows = rows[1:]   # the first time is before the loop variable has a value
    for row in rows:
        missing = [name for name in names if name not in row]
        if missing:
            sys.exit(f"{where}: {', '.join(missing)} has no value " +
                     ("in the first step" if is_for else "before the loop"))
    if len(rows) > MAX_TRACE_ROWS:
        sys.exit(f"{where}: the trace table would have {len(rows)} rows (at most {MAX_TRACE_ROWS})")
    labels = [f"after step {i}" for i in range(1, len(rows) + 1)]
    if not is_for:
        labels = ["before the loop", *labels[:-1]]
    return [{"label": label, "values": [row[name] for name in names]}
            for label, row in zip(labels, rows)]


def predict_answer(expr, space):
    """Evaluate one Predict item and describe its result the way Python shows it.

    Args:
        expr (str): An expression.
        space (dict): The namespace left by the level's code.

    Returns:
        str: The value as show_value writes it, or the name of the error it raises.
    """
    try:
        return show_value(eval(expr, dict(space)))
    except Exception as error:  # the answer to the item is the name of the error
        return type(error).__name__


class Sections:
    """The "### Name" sections of one level."""

    def __init__(self, sections, where):
        """Group the sections by name, checking that each name is known.

        Args:
            sections (list): Markdown of each section, starting with its heading.
            where (str): Description of the level, for error messages.
        """
        self.where = where
        self.found: dict[str, list[str]] = {}
        for section in sections:
            heading, _, content = section.partition("\n")
            name = heading[4:].strip()
            if name not in SECTIONS:
                sys.exit(f"{where}: unknown section ### {name}")
            if name in self.found and name not in REPEATABLE:
                sys.exit(f"{where}: more than one ### {name}")
            self.found.setdefault(name, []).append(content.strip())

    def one(self, name, code=False):
        """Return a section's Markdown, or its code block, or None if it is missing.

        Args:
            name (str): Name of the section.
            code (bool): Whether to return only the section's code block.

        Returns:
            str: The contents, or None.
        """
        if name not in self.found:
            return None
        content = self.found[name][0]
        return code_block(content, f"{self.where}, ### {name}") if code else content

    def all(self, name):
        """Return the Markdown of every section with this name.

        Args:
            name (str): Name of the section.

        Returns:
            list: The contents of each one, possibly empty.
        """
        return self.found.get(name, [])


def add_runnable(level, sec):
    """Add what a Write, Fill, or Arrange level needs to run the student's code.

    Args:
        level (dict): The level so far.
        sec (Sections): The level's sections.
    """
    where = sec.where
    level["given"] = sec.one("Given", code=True) or ""
    level["starter"] = sec.one("Starter", code=True) or ""
    level["input"] = sec.one("Input", code=True).split("\n") if sec.one("Input") else []
    level["solution"] = sec.one("Solution", code=True)
    if level["solution"] is None:
        sys.exit(f"{where}: missing ### Solution")
    if sec.one("Output") is not None:
        level["output"] = sec.one("Output", code=True)
    level["checks"] = [code_block(c, f"{where}, ### Check") for c in sec.all("Check")]
    if level["type"] in ("write", "arrange") and not level["checks"] and "output" not in level:
        sys.exit(f"{where}: needs a ### Check or an ### Output")
    # Mistakes that must not pass, for the tests (for a Fill level, completed code)
    wrong = [code_block(w, f"{where}, ### Wrong") for w in sec.all("Wrong")]
    if wrong:
        if level["type"] == "fill" and not level["checks"] and "output" not in level:
            sys.exit(f"{where}: ### Wrong needs a Fill level with a ### Check or an ### Output")
        level["wrong"] = wrong
    if sec.one("Files"):
        level["files"] = {
            m.group(1): m.group(3) for m in re.finditer(
                r"^`([^`]+)`:\s*\n```(\w*)\n(.*?)^```", sec.one("Files"), re.M | re.S)
        }


def add_fill(level, sec):
    """Add the code with blanks, and the right answer for each blank.

    Args:
        level (dict): The level so far.
        sec (Sections): The level's sections.
    """
    add_runnable(level, sec)
    level["code"] = sec.one("Code", code=True)
    if BLANK not in level["code"]:
        sys.exit(f"{sec.where}: the ### Code has no {BLANK} blanks")
    # Runs of spaces may differ, so comments can line up in both (blanks are wider than ___)
    parts = [re.sub(r"(\\ )+", " +", re.escape(p)) for p in level["code"].split(BLANK)]
    pattern = "^" + "(.+?)".join(parts) + "$"
    match = re.match(pattern, level["solution"], re.S)
    if not match:
        sys.exit(f"{sec.where}: the ### Solution doesn't line up with the blanks in ### Code")
    level["blanks"] = list(match.groups())


def add_arrange(level, sec):
    """Add the lines to put in order: the solution's, and any extra ones that don't belong.

    They have no indentation, which is part of the problem, and are mixed up by a hash, so that they
    are in the same order in every build.

    Args:
        level (dict): The level so far.
        sec (Sections): The level's sections.
    """
    add_runnable(level, sec)
    starter = level["starter"]
    if not level["solution"].startswith(starter):
        sys.exit(f"{sec.where}: the ### Solution doesn't begin with the ### Starter")
    right = lines_to_place(level)
    if len(right) < 3:
        sys.exit(f"{sec.where}: needs at least 3 lines to put in order")
    if any((len(line) - len(line.lstrip())) % 4 for line in right):
        sys.exit(f"{sec.where}: the ### Solution must be indented by 4 spaces at a time")
    right = [line.strip() for line in right]
    extra = (sec.one("Extra", code=True) or "").split("\n")
    extra = [line.strip() for line in extra if line.strip()]
    level["extras"] = len(extra)
    salt = 0
    while True:   # until they aren't already in the right order
        level["pieces"] = sorted(right + extra, key=lambda line: hashlib.sha256(
            f"{level['id']} {salt} {line}".encode()).hexdigest())
        if [line for line in level["pieces"] if line not in extra] != right:
            break
        salt += 1


def lines_to_place(level):
    """Find the lines of an Arrange level's solution that the student has to place.

    Args:
        level (dict): The level, with its starter code and solution.

    Returns:
        list: The lines after the starter code, with their indentation, leaving out blank ones.
    """
    return [line for line in level["solution"][len(level["starter"]):].split("\n") if line.strip()]


def add_predict(level, sec):
    """Add the code to read, and compute the answers by running it.

    Args:
        level (dict): The level so far.
        sec (Sections): The level's sections.
    """
    code = sec.one("Code", code=True) or ""
    level["code"] = code
    output, space = run_code(code)
    if sec.one("Items"):
        level["items"] = [
            {"expr": expr, "answer": predict_answer(expr, space)}
            for expr in code_block(sec.one("Items"), sec.where).split("\n") if expr.strip()
        ]
    elif sec.one("Table"):
        names = [name.strip() for name in code_block(sec.one("Table"), sec.where).split(",")]
        level["table"] = {"names": names, "rows": trace_loop(code, names, sec.where)}
    else:
        level["output"] = output.rstrip("\n")


def add_click(level, sec):
    """Add the code with clickable parts, and the steps that refer to them.

    Args:
        level (dict): The level so far.
        sec (Sections): The level's sections.
    """
    code = sec.one("Code", code=True)
    steps = sec.all("Step")
    if not steps:
        sys.exit(f"{sec.where}: needs at least one ### Step")
    level["code"] = code
    level["steps"] = [to_html(s) for s in steps]
    marked = {int(n) for m in MARK.finditer(code) for n in m.group(2).split(",")}
    if marked - set(range(len(steps) + 1)):  # 0 marks a choice that is never right
        sys.exit(f"{sec.where}: a {{{{text|n}}}} mark names a step that doesn't exist")
    for n in range(1, len(steps) + 1):
        if n not in marked:
            sys.exit(f"{sec.where}: nothing in the code is marked for step {n}")


def add_choose(level, sec):
    """Add the questions and their options.

    Args:
        level (dict): The level so far.
        sec (Sections): The level's sections.
    """
    questions = sec.all("Question")
    if not questions:
        sys.exit(f"{sec.where}: needs at least one ### Question")
    level["questions"] = [parse_checklist(q, sec.where) for q in questions]


ADD = {"write": add_runnable, "fill": add_fill, "predict": add_predict, "click": add_click,
       "choose": add_choose, "arrange": add_arrange}


def parse_terms(text, where):
    """Read a level's Terms, one "- **term**: meaning" per line.

    Args:
        text (str): The Terms section.
        where (str): The level, for error messages.

    Returns:
        list: One {"term", "meaning"} dictionary per term, with the meaning as plain text.
    """
    if "](level:" in text:
        sys.exit(f"{where}: a term's meaning can't link to a level (it's shown as plain text)")
    return [{"term": m.group(1), "meaning": m.group(2).strip()}
            for m in re.finditer(r"^- \*\*(.+?)\*\*:? (.+)$", text, re.M)]


BLOCKS = (ast.For, ast.While, ast.If, ast.Try)     # statements that nest
BRANCHES = (ast.For, ast.While, ast.If, ast.comprehension)
DEFINITIONS = (ast.FunctionDef, ast.ClassDef)
PROGRAM = re.compile(r"<pre><code[^>]*>(.*?)</code></pre>", re.S)   # a code block, in HTML
OPERATIONS = (ast.BinOp, ast.UnaryOp, ast.BoolOp, ast.Compare, ast.Call, ast.Subscript,
              ast.Attribute)   # what a reader has to evaluate


def parse_python(code):
    """Parse code for the difficulty rules.

    Args:
        code (str): Python code.

    Returns:
        ast.Module: The parsed code, or None if it isn't complete Python.
    """
    try:
        return ast.parse(code)
    except SyntaxError:
        return None


def uses(tree, kinds):
    """Tell whether a parsed program contains any node of the given kinds.

    Args:
        tree (ast.Module): The parsed program, or None.
        kinds (tuple): Classes of ast nodes.

    Returns:
        bool: True if a node of one of those kinds appears anywhere in the program.
    """
    return tree is not None and any(isinstance(node, kinds) for node in ast.walk(tree))


def nesting(node, depth=0):
    """Find how deeply loops, ifs, and trys are nested (an elif doesn't count).

    Args:
        node (ast.AST): The parsed program, or part of it.
        depth (int): How many blocks enclose the node.

    Returns:
        int: The deepest nesting in the node (1 for a loop with no block inside it).
    """
    deepest = depth
    for child in ast.iter_child_nodes(node):
        is_elif = isinstance(node, ast.If) and node.orelse == [child] and isinstance(child, ast.If)
        deepest = max(deepest, nesting(child, depth + (isinstance(child, BLOCKS) and not is_elif)))
    return deepest


def is_recursive(tree):
    """Tell whether any function in a parsed program calls itself.

    Args:
        tree (ast.Module): The parsed program.

    Returns:
        bool: True if the name of a function is called inside that function.
    """
    return any(isinstance(node, ast.Call) and getattr(node.func, "id", None) == function.name
               for function in ast.walk(tree) if isinstance(function, ast.FunctionDef)
               for node in ast.walk(function))


def operations(code):
    """Count the operators, calls, indexes, and attributes that a reader has to evaluate.

    Args:
        code (str): Python code.

    Returns:
        int: How many there are (0 if the code isn't complete Python).
    """
    tree = parse_python(code)
    return sum(isinstance(node, OPERATIONS) for node in ast.walk(tree)) if tree else 0


def rate(level):
    """Rate how hard a level is for a beginner: 0 (beginner) to 3 (expert).

    Reading levels (Choose, Click, Predict, Fill) are beginner or intermediate; an Arrange level can
    be advanced, and only a Write level, where the student writes code of their own, can be expert.
    See "Difficulty" in docs/levels.md.

    Args:
        level (dict): The level, with its type's sections added.

    Returns:
        int: The index of the rating in DIFFICULTY.
    """
    kind = level["type"]
    if kind == "choose":   # tracing or debugging a program, rather than knowing a fact
        programs = [question for question in level["questions"]
                    if any(uses(parse_python(html.unescape(code)), BRANCHES + DEFINITIONS)
                           for code in PROGRAM.findall(question["prompt"]))]
        return int(len(programs) >= len(level["questions"]) / 2)
    if kind == "click":   # deciding which lines run, rather than naming parts
        return int(uses(parse_python(MARK.sub(r"\1", level["code"])), (ast.If, ast.Try)))
    if kind == "fill":
        blanks = level["code"].count(BLANK)
        loops = uses(parse_python(level["solution"]), (ast.For, ast.While, ast.If))
        return int(blanks >= 4 or (blanks >= 3 and loops))
    if kind == "predict":
        items = level.get("items", [])
        return int(len(items) >= 7
                   or any(item["answer"].endswith("Error") for item in items)
                   or len(level.get("output", "").splitlines()) >= 3
                   or "table" in level
                   or uses(parse_python(level["code"]), BRANCHES + DEFINITIONS)
                   or operations(level["code"]) + sum(operations(i["expr"]) for i in items) >= 13)
    if kind == "arrange":
        tree = parse_python(level["solution"])
        depth, lines = nesting(tree) if tree else 0, len(lines_to_place(level))
        if depth >= 3 or (depth == 2 and lines >= 5):
            return 2
        return int(uses(tree, BLOCKS + (ast.comprehension, ast.ClassDef)) or lines >= 6)
    code = level["solution"]
    starter = level.get("starter", "")
    if starter and code.startswith(starter):   # the given def line isn't the student's work
        code = code[len(starter):]
    lines = len([line for line in code.split("\n") if line.strip()])
    body = lines - len(re.findall(r"^ *(?:def|class) ", code, re.M))   # without def and class lines
    size = len(re.sub(r"\s+", " ", code).strip())   # each run of spaces counts as one character
    tree = parse_python(level["solution"])
    if body >= 6:
        return 3
    if tree and (nesting(tree) >= 2 or is_recursive(tree)):
        return 2
    return int(uses(tree, BRANCHES + (ast.ClassDef,)) or lines >= 4 or size >= 60)


def difficulty(level, setting, where):
    """Rate a level, unless its difficulty: setting gives the rating.

    Args:
        level (dict): The level, with its type's sections added.
        setting (str): The level's difficulty: setting, or None.
        where (str): Description of the level, for error messages.

    Returns:
        int: The index of the rating in DIFFICULTY.
    """
    return rate(level) if setting is None else parse_difficulty(setting, where)


def parse_difficulty(setting, where):
    """Look up the rating in a difficulty: setting, of a level or a lab.

    Args:
        setting (str): The name of the rating.
        where (str): Description of the level or lab, for error messages.

    Returns:
        int: The index of the rating in DIFFICULTY.
    """
    if setting not in DIFFICULTY:
        sys.exit(f"{where}: difficulty must be one of {', '.join(DIFFICULTY)}")
    return DIFFICULTY.index(setting)


def parse_level(text, where):
    """Turn one "## Title" section into the dictionary the app uses.

    Args:
        text (str): Markdown of the level, starting with its heading.
        where (str): File name, for error messages.

    Returns:
        dict: Everything the app needs to show and check the level.
    """
    lines = text.strip().split("\n")
    title = lines[0][3:].strip()
    where = f"{where}: {title}"
    meta, lines = parse_meta(lines[1:], where)
    kind = meta.get("type")
    if kind not in TYPES:
        sys.exit(f"{where}: type must be one of {', '.join(TYPES)}")
    if not ID.fullmatch(meta.get("id", "")):
        sys.exit(f"{where}: id must be lowercase words separated by hyphens")

    body, *sections = split_outside_fences("\n".join(lines), "### ")
    sec = Sections(sections, where)
    level = {"id": meta["id"], "type": kind, "title": title, "lesson": to_html(body)}
    for key in ("require", "forbid"):
        if key in meta:
            level[key] = [quoted or plain.strip() for quoted, plain in PATTERN.findall(meta[key])]
    if "lines" in meta:
        level["lines"] = int(meta["lines"])
    if "formerly" in meta:
        level["formerly"] = [item.strip() for item in meta["formerly"].split(",")]
    for name in ("Task", "Hint", "Toolbox"):
        if sec.one(name) is None:
            sys.exit(f"{where}: missing ### {name}")
        level[name.lower()] = to_html(sec.one(name))
    if sec.one("Terms"):
        level["terms"] = parse_terms(sec.one("Terms"), where)
    ADD[kind](level, sec)
    level["difficulty"] = difficulty(level, meta.get("difficulty"), where)
    return level


def parse_chapter(path):
    """Read one chapter file.

    Args:
        path (str): Path of the Markdown file.

    Returns:
        dict: The chapter's id, title, introduction, and levels.
    """
    name = os.path.basename(path)
    meta, text = read_front_matter(path, name)
    intro, *levels = split_outside_fences(text, "## ")
    return {
        "id": meta["id"],
        "title": meta["title"],
        "intro": to_html(intro),
        "levels": [parse_level(level, name) for level in levels],
    }


def load_chapters():
    """Read every chapter, in the order of their file names.

    Returns:
        list: One dictionary per chapter.
    """
    chapters = [
        parse_chapter(os.path.join(LEVELS, name))
        for name in sorted(os.listdir(LEVELS)) if name.endswith(".md")
    ]
    seen = set()
    for chapter in chapters:
        for level in chapter["levels"]:
            for level_id in all_ids(level):
                if level_id in seen:
                    sys.exit(f"level id {level_id} is used twice")
                seen.add(level_id)
    return chapters


def all_ids(level):
    """List a level's id and its former ids.

    Args:
        level (dict): The level, from parse_level.

    Returns:
        list: The current id, and then any others.
    """
    return [level["id"], *level.get("formerly", [])]


def level_places(chapters):
    """Map every level id, including former ids, to its current id and a tooltip for links to it.

    Args:
        chapters (list): The chapters from parse_chapter.

    Returns:
        dict: (id, "Chapter N: Title") for each id.
    """
    where = {}
    for number, chapter in enumerate(chapters, 1):
        for level in chapter["levels"]:
            for level_id in all_ids(level):
                where[level_id] = (level["id"], f"Chapter {number}: {level['title']}")
    return where


def resolve_links(value, where, place):
    """Point the [text](level:id) links in HTML (or a list or dictionary of it) at their levels.

    Args:
        value (object): A string of HTML, or a list or dictionary holding them.
        where (dict): From level_places.
        place (str): Where the value came from, for error messages.

    Returns:
        object: The value with each link resolved.
    """
    def link(match):
        if match.group(1) not in where:
            sys.exit(f"{place}: there is no level {match.group(1)} to link to")
        level_id, tip = where[match.group(1)]
        return f'<a class="level-link" href="#/level/{level_id}" title="{html.escape(tip)}">'

    if isinstance(value, str):
        return LEVEL_LINK.sub(link, value)
    if isinstance(value, list):
        return [resolve_links(v, where, place) for v in value]
    if isinstance(value, dict):
        return {k: resolve_links(v, where, place) for k, v in value.items()}
    return value


def link_levels(chapters):
    """Resolve the links between levels, with each one's chapter and title as a tooltip.

    Args:
        chapters (list): The chapters from parse_chapter, changed in place.
    """
    where = level_places(chapters)
    for chapter in chapters:
        chapter["intro"] = resolve_links(chapter.get("intro", ""), where, chapter["title"])
        chapter["levels"] = [resolve_links(lv, where, lv["id"]) for lv in chapter["levels"]]


def color_shell(page):
    """Color the input in a lab's examples of the shell, marked as in a file of examples.

    Args:
        page (str): HTML from to_html.

    Returns:
        str: The HTML, with each [[input]] in a span, without its brackets.
    """
    def block(match):
        text = TYPED.sub(r'<span class="t-typed">\1</span>', match.group(1))
        return f'<pre><code class="language-text">{text}</code></pre>'
    return SHELL_BLOCK.sub(block, page)


def read_files(folder):
    """Read the text files in a folder.

    Args:
        folder (str): Path of the folder.

    Returns:
        dict: The text of each file, by name.
    """
    texts = {}
    for name in sorted(os.listdir(folder)):
        if name != "__pycache__":
            with open(os.path.join(folder, name), encoding="utf-8") as file:
                texts[name] = file.read()
    return texts


def count_tests(name, text):
    """Count the tests in a lab's file of tests or examples.

    Args:
        name (str): The file's name, which ends in .py or .txt.
        text (str): What it has.

    Returns:
        int: The number of test functions, or of examples.
    """
    return len(re.findall(r"^def test" if name.endswith(".py") else r"^# ", text, re.M))


def load_lab(lab_id, chapters):
    """Read one lab.

    Args:
        lab_id (str): Name of its folder.
        chapters (list): The chapters from parse_chapter.

    Returns:
        dict: The lab's id, title, chapter, rating, card, instructions, and files; which file
            students write, which one tests it, and how many tests that has.
    """
    where = f"labs/{lab_id}"
    if not ID.fullmatch(lab_id):
        sys.exit(f"{where}: an id has only lowercase letters, digits, and hyphens")
    meta, text = read_front_matter(os.path.join(LABS, lab_id, "lab.md"), where)
    if set(meta) != {"title", "after", "difficulty", "card"}:
        sys.exit(f"{where}: expected title:, after:, difficulty:, and card: in the front matter")
    meta["difficulty"] = parse_difficulty(meta["difficulty"], where)
    if meta["after"] not in [chapter["id"] for chapter in chapters]:
        sys.exit(f"{where}: there is no chapter {meta['after']}")
    files = read_files(os.path.join(LABS, lab_id, "files"))
    tests = [name for name in files if re.fullmatch(r"test_\w+\.(py|txt)", name)]
    main = re.sub(r"^test_|\.\w+$", "", tests[0]) + ".py" if len(tests) == 1 else None
    if main not in files:
        sys.exit(f"{where}: expected one file of tests, named for the file that it tests")
    text = resolve_links(color_shell(to_html(text)), level_places(chapters), where)
    return {"id": lab_id, **meta, "text": text, "files": files, "main": main, "test": tests[0],
            "count": count_tests(tests[0], files[tests[0]])}


def load_labs(chapters):
    """Read every lab, in the order of the chapters that they come after.

    Args:
        chapters (list): The chapters from parse_chapter.

    Returns:
        list: One dictionary per lab.
    """
    order = [chapter["id"] for chapter in chapters]
    labs = [load_lab(name, chapters) for name in sorted(os.listdir(LABS))]
    return sorted(labs, key=lambda lab: order.index(lab["after"]))


def read_released():
    """Read levels/released.txt: one id per line, followed by "retired" if it was removed.

    Returns:
        dict: Each released id, mapped to whether it is retired.
    """
    released = {}
    if os.path.exists(RELEASED):
        with open(RELEASED, encoding="utf-8") as file:
            for line in file:
                words = line.split("#")[0].split()
                if words:
                    released[words[0]] = words[1:] == ["retired"]
    return released


def missing_released(chapters, released):
    """Find released levels that have disappeared without being renamed or retired.

    Args:
        chapters (list): The chapters, from load_chapters().
        released (dict): From read_released().

    Returns:
        list: The ids of the missing levels.
    """
    levels = [level for chapter in chapters for level in chapter["levels"]]
    known = {i for level in levels for i in all_ids(level)}
    return [i for i, retired in released.items() if not retired and i not in known]


def stamped(page):
    """Add a hash of each file to its link in a page, so browsers notice when the file changes.

    Also sets the body's data-version to the newest release in the changelog.

    Args:
        page (str): The HTML of one of the app's pages.

    Returns:
        str: The HTML, with each link ending in ?v= and the file's current hash, and the version.
    """
    for name in STAMPED:
        with open(os.path.join(APP, name), "rb") as file:
            digest = hashlib.sha256(file.read()).hexdigest()[:8]
        page = re.sub(rf'"{re.escape(name)}(\?v=\w+)?"', f'"{name}?v={digest}"', page)
    return re.sub(r'data-version="[^"]*"', f'data-version="{read_changelog()[0]}"', page)


def stamp_pages():
    """Update the version, and the hashes in the links, of every page."""
    for path in PAGES:
        with open(path, encoding="utf-8") as file:
            page = file.read()
        with open(path, "w", encoding="utf-8") as file:
            file.write(stamped(page))


def grader_outline(chapters):
    """List what the autograder needs to know about each level, which is all it knows about them.

    Args:
        chapters (list): The chapters from parse_chapter.

    Returns:
        list: One dictionary per level, in order.
    """
    outline = []
    for chapter in chapters:
        for level in chapter["levels"]:
            entry = {"id": level["id"], "title": level["title"], "chapter": chapter["id"],
                     "type": level["type"]}
            if level["type"] == "write" and level["starter"]:
                # not typed by the student, for the typing-speed check
                entry["starter"] = level["starter"]
            if "formerly" in level:
                entry["formerly"] = level["formerly"]
            outline.append(entry)
    return outline


def with_ids(page, chapters):
    """Update the list of chapter and level ids in a page of the docs.

    Args:
        page (str): The Markdown, with a comment before and after the list.
        chapters (list): The chapters, from load_chapters().

    Returns:
        str: The Markdown, with a table of the current ids between the comments.
    """
    rows = ["| Chapter | Id | Ids of its levels |", "| --- | --- | --- |"]
    for n, chapter in enumerate(chapters, 1):
        ids = ", ".join(f"`{level['id']}`" for level in chapter["levels"])
        rows.append(f"| {n}. {chapter['title']} | `{chapter['id']}` | {ids} |")
    before, start, rest = page.partition("<!-- ids, written by build.py -->\n")
    _, end, after = rest.partition("<!-- end of ids -->\n")
    if not start or not end:
        sys.exit("docs/grading.md: the comments around the list of ids are missing")
    return before + start + "\n".join(["", *rows, "", ""]) + end + after


def read_changelog(path=CHANGELOG):
    """Read the changelog for the app's "What's new" page.

    Args:
        path (str): The changelog, in the format of Keep a Changelog.

    Returns:
        tuple: The current version (the newest release), and the releases as HTML, newest first,
            without the title, the introduction, or the Unreleased section.
    """
    with open(path, encoding="utf-8") as file:
        text = file.read()
    releases = list(RELEASE.finditer(text))
    if not releases:
        sys.exit(f"{path}: no release headings like ## [1.4.0] - 2026-11-07")
    versions = [tuple(map(int, m.group(1).split("."))) for m in releases]
    if versions != sorted(versions, reverse=True) or len(set(versions)) < len(versions):
        sys.exit(f"{path}: the releases must go from newest to oldest")
    body = RELEASE.sub(lambda m: f"## {m.group(1)} · {MONTHS[int(m.group(3)) - 1]} "
                                 f"{int(m.group(4))}, {m.group(2)}", text[releases[0].start():])
    return releases[0].group(1), to_html(body)


def main():
    """Write everything that is generated from the levels, and record any new level ids."""
    chapters = load_chapters()
    labs = load_labs(chapters)
    link_levels(chapters)
    released = read_released()
    missing = missing_released(chapters, released)
    if missing:
        sys.exit("These released levels are gone: " + ", ".join(missing) + ". If one was renamed, "
                 "add formerly: <old id> to it; if it was removed, add 'retired' after its id in "
                 "levels/released.txt; if it was never published, delete its line there.")
    new = [level["id"] for c in chapters for level in c["levels"] if level["id"] not in released]
    if new:
        with open(RELEASED, "a", encoding="utf-8") as file:
            file.write("".join(f"{level_id}\n" for level_id in new))

    outline = grader_outline(chapters)
    # The version comes from that list only, so it changes (and the autograder needs rebuilding)
    # when the levels that are scored change, but not for a lesson, hint, solution, or check
    version = hashlib.sha256(json.dumps(outline, ensure_ascii=False).encode()).hexdigest()[:8]
    data = json.dumps(chapters, indent=1, ensure_ascii=False)
    changes = read_changelog()[1]   # first, so a bad changelog leaves levels.js whole
    with open(OUTPUT, "w", encoding="utf-8") as file:
        file.write("// Generated by build.py from levels/ and CHANGELOG.md. Do not edit.\n")
        file.write(f'const LEVELS_VERSION = "{version}";\n')
        file.write(f"const CHANGELOG = {json.dumps(changes, ensure_ascii=False)};\n")
        file.write(f"const CHAPTERS = {data};\n")
    with open(LABS_OUTPUT, "w", encoding="utf-8") as file:
        file.write("// Generated by build.py from labs/. Do not edit.\n")
        file.write(f"const LABS = {json.dumps(labs, indent=1, ensure_ascii=False)};\n")
    with open(GRADER, "w", encoding="utf-8") as file:
        names = [{"id": c["id"], "title": c["title"]} for c in chapters]
        data = {"version": version, "chapters": names, "levels": outline}
        json.dump(data, file, indent=1, ensure_ascii=False)
        file.write("\n")
    with open(GRADING, encoding="utf-8") as file:
        page = file.read()
    with open(GRADING, "w", encoding="utf-8") as file:
        file.write(with_ids(page, chapters))
    stamp_pages()
    count = sum(len(c["levels"]) for c in chapters)
    print(f"Wrote {count} levels in {len(chapters)} chapters to app/levels.js, "
          f"and {len(labs)} labs to app/labs.js")


if __name__ == "__main__":
    main()
