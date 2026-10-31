#!/usr/bin/env python3
"""Build levels.js for the Python Refresher from the chapter files in levels/.

Each chapter is one Markdown file. Its front matter names the chapter, and
each level is a "## Title" section. The answers to Predict levels are computed
here by running the code with real Python, so they can't contain typos. Run
"python build.py" after editing a chapter, and "pytest" to check that every
model solution passes its own checks.
"""

import contextlib
import io
import json
import os
import re
import sys
import tempfile

import markdown

HERE = os.path.dirname(os.path.abspath(__file__))
LEVELS = os.path.join(HERE, "levels")
OUTPUT = os.path.join(HERE, "levels.js")
GRADER = os.path.join(HERE, "grader", "levels.json")   # the levels the autograder scores

TYPES = ("write", "predict", "click", "choose", "fill")
SECTIONS = (
    "Task", "Given", "Starter", "Input", "Output", "Check", "Solution", "Hint",
    "Code", "Items", "Step", "Question", "Toolbox", "Terms", "Files",
)
REPEATABLE = ("Check", "Step", "Question")  # sections a level may have more than once

FENCE = re.compile(r"^```(\w*)[^\n]*\n(.*?)^```\s*$", re.M | re.S)
MARK = re.compile(r"\{\{(.+?)\|([\d,]+)\}\}")  # {{text|1,2}} in a Click level's code
BLANK = "___"  # a blank in a Fill level's code


def to_html(text):
    """Convert a Markdown fragment to HTML.

    Args:
        text (str): Markdown source.

    Returns:
        str: The HTML, with fenced code blocks left for the app to highlight.
    """
    return markdown.markdown(text.strip(), extensions=["fenced_code", "tables"])


def split_outside_fences(text, prefix):
    """Split text at lines that start with prefix, ignoring lines in code blocks.

    Args:
        text (str): Markdown source.
        prefix (str): Heading marker such as "## ".

    Returns:
        list: The text before the first heading, then one string per heading
            (beginning with the heading line).
    """
    parts = [[]]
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


def parse_checklist(text, where):
    """Split a Choose question into its prompt and its options.

    Args:
        text (str): Markdown with the prompt, then "- [x]" and "- [ ]" items.
        where (str): Description of the question, for error messages.

    Returns:
        dict: The prompt as HTML, the options as HTML, and the correct index.
    """
    prompt, options, answer = [], [], None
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


def run_code(code, inputs=()):
    """Run code with real Python and capture what it prints.

    Args:
        code (str): The program to run.
        inputs (tuple): Lines for input() to return, in order.

    Returns:
        tuple: The printed output and the namespace the code ran in.
    """
    feed = iter(inputs)
    space = {"__name__": "__main__", "input": lambda prompt="": print(prompt, end="") or next(feed)}
    out = io.StringIO()
    # In a scratch folder, in case the code writes files
    with tempfile.TemporaryDirectory() as folder, contextlib.chdir(folder):
        with contextlib.redirect_stdout(out):
            exec(code, space)
    return out.getvalue(), space


def predict_answer(expr, space):
    """Evaluate one Predict item and describe its result the way Python shows it.

    Args:
        expr (str): An expression.
        space (dict): The namespace left by the level's code.

    Returns:
        str: The repr of the value, or the name of the error it raises.
    """
    try:
        return repr(eval(expr, dict(space)))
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
        self.found = {}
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
    """Add what a Write or Fill level needs to run the student's code.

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
    if level["type"] == "write" and not level["checks"] and "output" not in level:
        sys.exit(f"{where}: needs a ### Check or an ### Output")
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
    pattern = "^" + "(.+?)".join(re.escape(p) for p in level["code"].split(BLANK)) + "$"
    match = re.match(pattern, level["solution"], re.S)
    if not match:
        sys.exit(f"{sec.where}: the ### Solution doesn't line up with the blanks in ### Code")
    level["blanks"] = list(match.groups())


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
       "choose": add_choose}


def parse_level(text, chapter, where):
    """Turn one "## Title" section into the dictionary the app uses.

    Args:
        text (str): Markdown of the level, starting with its heading.
        chapter (str): Id of the chapter it belongs to.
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
    if not meta.get("id", "").startswith(chapter + "-"):
        sys.exit(f"{where}: id must start with {chapter}-")

    body, *sections = split_outside_fences("\n".join(lines), "### ")
    sec = Sections(sections, where)
    level = {"id": meta["id"], "type": kind, "title": title, "lesson": to_html(body)}
    for key in ("require", "forbid"):
        if key in meta:
            level[key] = [item.strip().strip("`") for item in meta[key].split(",")]
    if "lines" in meta:
        level["lines"] = int(meta["lines"])
    for name in ("Task", "Hint", "Toolbox"):
        if sec.one(name) is None:
            sys.exit(f"{where}: missing ### {name}")
        level[name.lower()] = to_html(sec.one(name))
    if sec.one("Terms"):
        level["terms"] = [
            {"term": m.group(1), "meaning": m.group(2).strip()}
            for m in re.finditer(r"^- \*\*(.+?)\*\*:? (.+)$", sec.one("Terms"), re.M)
        ]
    ADD[kind](level, sec)
    return level


def parse_chapter(path):
    """Read one chapter file.

    Args:
        path (str): Path of the Markdown file.

    Returns:
        dict: The chapter's id, title, week, introduction, and levels.
    """
    name = os.path.basename(path)
    with open(path, encoding="utf-8") as file:
        text = file.read()
    match = re.match(r"^---\n(.*?)\n---\n", text, re.S)
    if not match:
        sys.exit(f"{name}: expected front matter between --- lines")
    meta, _ = parse_meta(match.group(1).split("\n"), name)
    intro, *levels = split_outside_fences(text[match.end():], "## ")
    return {
        "id": meta["id"],
        "title": meta["title"],
        "week": meta["week"],
        "intro": to_html(intro),
        "levels": [parse_level(level, meta["id"], name) for level in levels],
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
            if level["id"] in seen:
                sys.exit(f"duplicate level id {level['id']}")
            seen.add(level["id"])
    return chapters


def main():
    """Write levels.js from the chapter files, and the list of levels for the autograder."""
    chapters = load_chapters()
    data = json.dumps(chapters, indent=1, ensure_ascii=False)
    with open(OUTPUT, "w", encoding="utf-8") as file:
        file.write("// Generated by build.py from the files in levels/. Do not edit.\n")
        file.write(f"const CHAPTERS = {data};\n")
    outline = [
        {"id": level["id"], "title": level["title"], "chapter": chapter["title"],
         "week": int(chapter["week"])}
        for chapter in chapters for level in chapter["levels"]
    ]
    with open(GRADER, "w", encoding="utf-8") as file:
        json.dump(outline, file, indent=1, ensure_ascii=False)
        file.write("\n")
    count = sum(len(c["levels"]) for c in chapters)
    print(f"Wrote {count} levels in {len(chapters)} chapters to levels.js")


if __name__ == "__main__":
    main()
