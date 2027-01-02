"""Check that compare.py finds what two students' progress files share, and nothing else."""

import copy
import json
import subprocess
import sys
from pathlib import Path

GRADER = Path(__file__).parent.parent / "grader"
SAMPLE = json.loads((GRADER / "pytrail.json").read_text(encoding="utf-8"))


def progress(n, count=8):
    # A student's file: some levels, each finished at its own time
    data = copy.deepcopy(SAMPLE)
    data["student"] = {"name": f"Student {n}", "email": f"s{n}@example.edu"}
    data["install"] = f"browser{n}"
    data["levels"] = {level: {**record, "finished": f"2026-11-{n:02}T10:00:{i:02}Z"}
                      for i, (level, record) in enumerate(list(data["levels"].items())[:count])}
    return data


def run(folder, files, metadata=""):
    # Save the files the way that Gradescope does, and return the lines after the blank one, and those before it
    for name, data in files.items():
        (folder / name).mkdir()
        text = data if isinstance(data, str) else json.dumps(data)
        (folder / name / "pytrail.json").write_text(text, encoding="utf-8")
    if metadata:
        (folder / "submission_metadata.yml").write_text(metadata, encoding="utf-8")
    result = subprocess.run([sys.executable, GRADER / "compare.py", folder], capture_output=True, text=True, check=True)
    before, after = result.stdout.split("\n\n")
    return after.splitlines(), before.splitlines()


def test_different_students(tmp_path):
    found, top = run(tmp_path, {f"submission_{n}": progress(n) for n in (1, 2, 3)})
    assert found == ["Nothing appears under more than one student."]
    assert top == ["Compared the progress files of 3 students."]


def test_same_email_now_or_before(tmp_path):
    a, b, c = progress(1), progress(2), progress(3)
    b["emails"] = [{"email": " S1@Example.edu", "at": "2026-11-01T00:00:00Z"}]
    c["student"]["email"] = ""   # and two files with no email don't match
    d = progress(4)
    d["student"]["email"] = ""
    found, _ = run(tmp_path, {"submission_1": a, "submission_2": b, "submission_3": c, "submission_4": d})
    assert found == ["Same email, s1@example.edu: submission_1, submission_2"]


def test_same_google_account(tmp_path):
    a, b, c = progress(1), progress(2), progress(3)
    a["student"]["google"] = "Ada@gmail.com"
    b["student"]["google"] = "ada@gmail.com"
    c["student"]["google"] = "s1@example.edu"   # a course email isn't compared with an account
    found, _ = run(tmp_path, {"submission_1": a, "submission_2": b, "submission_3": c})
    assert found == ["Same Google account, ada@gmail.com: submission_1, submission_2"]


def test_same_browser(tmp_path):
    a, b = progress(1), progress(2)
    b["loads"] = [{"email": "", "install": "browser1", "at": "2026-11-01T00:00:00Z"}]
    found, _ = run(tmp_path, {"submission_1": a, "submission_2": b})
    assert found == ["Same browser, browser1: submission_1, submission_2"]


def test_copied_progress_with_everything_else_changed(tmp_path):
    a, b, c = progress(1), progress(2), progress(3)
    b["levels"] = copy.deepcopy(a["levels"])
    for level in list(a["levels"])[:4]:   # one fewer than what counts as unusual
        c["levels"][level]["finished"] = a["levels"][level]["finished"]
    found, _ = run(tmp_path, {"submission_1": a, "submission_2": b, "submission_3": c})
    assert found == ["8 levels finished at the same times: submission_1, submission_2"]


METADATA = """---
submission_1:
  :submitters:
  - :name: Ada Lovelace
    :sid: '1'
    :email: ada@example.edu
  :created_at: 2026-11-09 10:00:00.000000000 Z
submission_2:
  :submitters:
  - :name: Alan Turing
    :sid: '2'
    :email: alan@example.edu
submission_3:
  :submitters:
  - :name: Ada Lovelace
    :email: ada@example.edu
"""


def test_names_from_gradescope(tmp_path):
    # Two submissions by one student are fine, but another's Gradescope email in a file isn't
    a, b = progress(1), progress(2)
    b["emails"] = [{"email": "ada@example.edu", "at": "2026-11-01T00:00:00Z"}]
    found, top = run(tmp_path, {"submission_1": a, "submission_2": b, "submission_3": a}, METADATA)
    assert found == ["Same email, ada@example.edu: ada@example.edu, alan@example.edu"]
    assert top == ["Compared the progress files of 2 students."]


def test_damaged_files(tmp_path):
    broken = {**progress(2), "student": None, "loads": [3], "emails": "x", "install": 5, "levels": {"a": None}}
    found, top = run(tmp_path, {"one": "not JSON", "two": "[]", "three": broken, "four": progress(1)})
    assert found == ["Nothing appears under more than one student."]
    assert top[0] == "Compared the progress files of 2 students."
    assert sorted(top[1:]) == ["Not a progress file: one/pytrail.json", "Not a progress file: two/pytrail.json"]
