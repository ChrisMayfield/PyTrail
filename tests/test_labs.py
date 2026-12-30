"""Check that each lab's solution passes its tests, and that the starter code and wrong versions don't.

Each version runs twice: in real Python, and in the IDE's session.js, with Skulpt in Node.
"""

import json
import os
import re
import subprocess
import sys

import pytest

import build

HERE = os.path.dirname(os.path.abspath(__file__))
CHAPTERS = build.load_chapters()
LABS = {lab["id"]: lab for lab in build.load_labs(CHAPTERS)}


def versions(lab_id):
    """Find every version of a lab's files: the starter code, the solution, and each wrong one.

    Args:
        lab_id (str): The lab's id.

    Returns:
        dict: The files that each version changes, by name.
    """
    folder = os.path.join(build.LABS, lab_id)
    found = {"starter": {}, "solution": build.read_files(os.path.join(folder, "solution"))}
    for name in sorted(os.listdir(os.path.join(folder, "wrong"))):
        found[f"wrong/{name}"] = build.read_files(os.path.join(folder, "wrong", name))
    return found


VERSIONS = {(lab_id, name): changed for lab_id in LABS for name, changed in versions(lab_id).items()}
each_version = pytest.mark.parametrize("lab_id, version", VERSIONS, ids=[" ".join(version) for version in VERSIONS])


def all_files(lab_id, version):
    return {**LABS[lab_id]["files"], **VERSIONS[lab_id, version]}


def passes_examples(folder, main, text):
    # Whether a program does what each example says, in real Python, where what is typed isn't in the output
    for example in re.split(r"^# .*\n", text, flags=re.M)[1:]:
        typed = re.findall(r"\[\[(.*)\]\]$", example, re.M)
        expected = re.sub(r"\[\[.*\]\]\n", "", example)
        result = subprocess.run([sys.executable, "-B", main], input="".join(line + "\n" for line in typed),
                                capture_output=True, text=True, cwd=folder)
        if result.returncode or result.stdout.strip() != expected.strip():
            return False
    return True


@pytest.fixture(scope="module")
def results(skulpt):
    scenarios = {}
    for lab_id, version in VERSIONS:
        lab = LABS[lab_id]
        step = ["test", lab["test"]] if lab["test"].endswith(".py") else ["examples", [lab["main"], lab["test"]]]
        scenarios[f"{lab_id} {version}"] = {"files": all_files(lab_id, version), "steps": [step]}
    result = subprocess.run(["node", os.path.join(HERE, "check_ide.js"), skulpt], input=json.dumps(scenarios),
                            capture_output=True, text=True, cwd=HERE, timeout=60)
    assert result.returncode == 0, result.stderr
    return json.loads(result.stdout)


@each_version
def test_in_python(lab_id, version, tmp_path):
    lab = LABS[lab_id]
    for name, text in all_files(lab_id, version).items():
        (tmp_path / name).write_text(text, encoding="utf-8")
    if lab["test"].endswith(".txt"):
        passed = passes_examples(tmp_path, lab["main"], lab["files"][lab["test"]])
    else:
        result = subprocess.run([sys.executable, "-B", "-m", "pytest", "-q", "-p", "no:cacheprovider", lab["test"]],
                                capture_output=True, text=True, cwd=tmp_path)
        assert result.returncode in (0, 1), result.stdout   # the tests ran
        passed = result.returncode == 0
    assert passed == (version == "solution")


@each_version
def test_in_skulpt(lab_id, version, results):
    step = results[f"{lab_id} {version}"]["results"][0]
    assert step["status"] == "ok" and step["error"] is None
    assert step["count"] == len(step["tests"]) == LABS[lab_id]["count"]
    failed = [t["name"] for t in step["tests"] if t["error"] or t.get("difference")]
    assert bool(failed) == (version != "solution"), failed


@each_version
def test_files_replace_the_starter(lab_id, version):
    lab = LABS[lab_id]
    changed = set(VERSIONS[lab_id, version])
    assert changed <= set(lab["files"]) - {lab["test"]}
    assert (lab["main"] in changed) == (version != "starter")


def test_labs_are_built():
    with open(build.LABS_OUTPUT, encoding="utf-8") as file:
        assert json.loads(file.read().split("const LABS = ")[1].rstrip(";\n")) == list(LABS.values())


def test_each_rating_has_labs():
    ratings = [lab["difficulty"] for lab in LABS.values()]
    assert all(ratings.count(n) >= 2 for n in range(len(build.DIFFICULTY)))


def test_instructions_color_the_input():
    text = LABS["road-trip"]["text"]
    assert 'Miles: <span class="t-typed">742.5</span>\n' in text and "[[" not in text


def test_instructions_name_the_test_file():
    for lab in LABS.values():
        assert f"<code>{lab['test']}</code>" in lab["text"]
        assert "<h2>Write your own tests</h2>" in lab["text"]


@pytest.mark.parametrize("change, message", [
    (("after: io", "after: nope"), "no chapter nope"),
    (("card: ", "cards: "), "expected title:, after:, difficulty:, and card:"),
    (("difficulty: beginner", "difficulty: easy"), "difficulty must be one of"),
    (("---\n", ""), "front matter"),
])
def test_bad_lab(change, message, tmp_path, monkeypatch):
    folder = tmp_path / "road-trip"
    folder.mkdir()
    with open(os.path.join(build.LABS, "road-trip", "lab.md"), encoding="utf-8") as file:
        (folder / "lab.md").write_text(file.read().replace(*change), encoding="utf-8")
    monkeypatch.setattr(build, "LABS", str(tmp_path))
    with pytest.raises(SystemExit, match=message):
        build.load_lab("road-trip", CHAPTERS)
