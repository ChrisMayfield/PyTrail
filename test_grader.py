"""Check the autograder's scoring on variations of the sample progress file.

grader/pytrail.json was exported by the app itself (after solving
every level in a browser), so it also checks that Python computes the same
checksum as the app's JavaScript.
"""

import copy
import importlib.util
import os
import re
import zipfile

import pytest

HERE = os.path.dirname(os.path.abspath(__file__))
SPEC = importlib.util.spec_from_file_location("grader", os.path.join(HERE, "grader", "test_pytrail.py"))
assert SPEC is not None and SPEC.loader is not None, "grader/test_pytrail.py is missing"
grader = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(grader)

ADA = "lovelaam@dukes.jmu.edu"     # the student in the sample
ALAN = "turinga@dukes.jmu.edu"
SAMPLE = grader.load("pytrail.json")
# Levels added since the sample was made would count as unfinished, so score only the ones in it
LEVELS = [level for level in grader.LEVELS if level["id"] in SAMPLE["levels"]]


def signed(data):
    # The data with a fresh checksum, as the app would write it
    data["checksum"] = grader.checksum(data)
    return data


@pytest.fixture
def data():
    return copy.deepcopy(SAMPLE)


def test_checksum_matches_the_app():
    assert grader.checksum(SAMPLE) == SAMPLE["checksum"]


def test_full_credit(data):
    assert grader.problem(data) == ""
    assert grader.achievement(data, LEVELS)[0] == len(LEVELS)
    assert grader.effort(data, LEVELS)[0] == grader.TOTAL - len(LEVELS)
    assert grader.concerns(data, LEVELS, ADA) == []
    assert grader.concerns(data, LEVELS, "") == []


def test_half_finished(data):
    for level in LEVELS[::2]:
        del data["levels"][level["id"]]
    kept = len(LEVELS[1::2])
    assert grader.achievement(signed(data), LEVELS)[0] == kept
    assert grader.effort(data, LEVELS)[0] == round(grader.effort_points(LEVELS) * kept / len(LEVELS), 2)
    assert grader.concerns(data, LEVELS, ADA) == []


def test_show_me_is_partial_credit(data):
    for record in data["levels"].values():
        record["result"] = "shown"
    signed(data)
    assert grader.achievement(data, LEVELS)[0] == len(LEVELS) * grader.SHOWN_CREDIT
    assert any("Show me" in c for c in grader.concerns(data, LEVELS, ADA))


def test_show_me_by_chapter(data):
    first = next(level for level in LEVELS if level["chapter"] == LEVELS[0]["chapter"])
    data["levels"][first["id"]]["result"] = "shown"
    feedback = grader.achievement(signed(data), LEVELS)[1].split("\n")
    total = sum(level["chapter"] == first["chapter"] for level in LEVELS)
    assert f"1. {first['chapter']}: {total} of {total} (1 with Show me)" in feedback
    assert not any("Show me)" in line for line in feedback if line.startswith("2. "))


def test_unfinished_levels_still_earn_effort(data):
    for record in data["levels"].values():
        record["result"] = "unfinished"
    signed(data)
    assert grader.achievement(data, LEVELS)[0] == 0
    assert grader.effort(data, LEVELS)[0] == grader.effort_points(LEVELS)


def test_unknown_levels_are_ignored(data):
    data["levels"]["retired-level"] = {"result": "solved", "tries": 1, "active_seconds": 60}
    signed(data)
    assert grader.achievement(data, LEVELS)[0] == len(LEVELS)


def test_edited_file(data):
    first = next(iter(data["levels"].values()))
    first["active_seconds"] += 600
    assert any("checksum" in c for c in grader.concerns(data, LEVELS, ADA))


def test_someone_elses_file(data):
    assert any("submitted by" in c for c in grader.concerns(data, LEVELS, ALAN))
    data["student"]["email"] = ""
    assert any("no email" in c for c in grader.concerns(signed(data), LEVELS, ALAN))


def test_too_fast(data):
    for record in data["levels"].values():
        record["active_seconds"] = 2
        for attempt in record["attempts"]:
            attempt["t"] = 1
    signed(data)
    assert grader.effort(data, LEVELS)[0] == 0
    assert any("less than" in c for c in grader.concerns(data, LEVELS, ADA))


def first_write(data):
    # The first level in the sample with a correct answer typed into the editor, and that answer
    for level in LEVELS:
        if level["type"] == "write":
            record = data["levels"][level["id"]]
            return level, record, grader.correct_answer(record)
    raise AssertionError("no Write level in the sample")


def test_typed_too_fast(data):
    level, record, attempt = first_write(data)
    attempt["answer"] = "x" * 100
    attempt["t"] = 5   # 20 characters per second
    found = grader.concerns(signed(data), LEVELS, ADA)
    assert "1 finished level was answered faster than 10 characters per second of active time." in found
    attempt["t"] = 30  # about 3 per second
    assert grader.typed_too_fast(data, LEVELS) == 0


def test_typing_speed_counts_only_what_was_typed():
    # Not whitespace, starter code, JSON punctuation, or clicked answers
    write = {"type": "write", "starter": "def f(n):"}
    assert grader.typed(write, "def f(n):\n    return n") == 7
    assert grader.typed({"type": "fill"}, '["total", ""]') == 5
    assert grader.typed({"type": "predict"}, "Hello, world!\n") == 12
    assert grader.typed({"type": "choose"}, '["a long option the student clicked"]') == 0
    assert grader.typed({"type": "click"}, "step 1: x, y") == 0


def test_pasted_answers(data):
    assert grader.pasted_answers(data, LEVELS) == 0   # the sample has no pastes
    level, record, attempt = first_write(data)
    attempt["answer"] = "y" * 60
    record["pasted"] = 25   # less than half of the answer
    assert grader.pasted_answers(signed(data), LEVELS) == 0
    record["pasted"] = 45
    found = grader.concerns(signed(data), LEVELS, ADA)
    assert "1 finished level was answered mostly by pasting." in found


def test_loaded_from_someone_else(data):
    data["loads"] = [{"email": ADA, "install": "a1", "at": "2026-11-01T00:00:00Z"},
                     {"email": ALAN, "install": "b2", "at": "2026-11-02T00:00:00Z"}]
    for i, level in enumerate(LEVELS[:3]):
        data["levels"][level["id"]]["load"] = i % 2   # two from the student's own file, one from turinga's
    found = grader.concerns(signed(data), LEVELS, ADA)
    assert found == [f"1 level was loaded from a file belonging to {ALAN}."]


def test_finished_under_another_email(data):
    # The email was Alan's until noon, then Ada's; three levels were finished in the morning
    data["emails"] = [{"email": ALAN, "at": "2026-11-02T08:00:00Z"}, {"email": ADA, "at": "2026-11-02T12:00:00Z"}]
    for record in data["levels"].values():
        record["finished"] = "2026-11-02T13:00:00Z"
    for level in LEVELS[:3]:
        data["levels"][level["id"]]["finished"] = "2026-11-02T09:00:00Z"
    found = grader.concerns(signed(data), LEVELS, ADA)
    assert f"3 levels were finished while the email was {ALAN}." in found


def test_levels_before_any_email_are_fine(data):
    data["emails"] = [{"email": ADA, "at": "2099-01-01T00:00:00Z"}]   # set after every level was finished
    assert grader.finished_under_other_emails(signed(data), LEVELS, ADA) == []


def test_case_doesnt_matter():
    assert grader.same_email(" LoveLaAm@Dukes.JMU.edu ") == ADA
    assert grader.concerns(SAMPLE, LEVELS, "LoveLaAm@Dukes.JMU.edu") == []


def test_faculty_and_student_domains_differ():
    # Faculty have @jmu.edu addresses and students @dukes.jmu.edu, so they are different people
    assert grader.same_email("lovelaam@jmu.edu") != ADA
    assert f"The file belongs to {ADA}, but it was submitted by lovelaam@jmu.edu." in grader.concerns(
        SAMPLE, LEVELS, "lovelaam@jmu.edu")


def test_times_out_of_order(data):
    first = next(iter(data["levels"].values()))
    first["finished"] = "2020-01-01T00:00:00Z"
    assert any("out of order" in c for c in grader.concerns(signed(data), LEVELS, ADA))


@pytest.mark.parametrize("bad", [[], {"app": "css-diner", "levels": {}}, {"app": "pytrail"}])
def test_not_a_progress_file(bad):
    assert grader.problem(bad)


def test_total_doesnt_depend_on_the_number_of_levels(data):
    # As if levels had been removed: still 1 point per level, and effort takes up the rest
    fewer = LEVELS[:50]
    assert grader.achievement(data, fewer)[0] == 50
    assert grader.achievement(data, fewer)[0] + grader.effort(data, fewer)[0] == grader.TOTAL


@pytest.mark.parametrize(("path", "column"), [
    (os.path.join("docs", "grading.md"), "week"),
    (os.path.join("..", "..", "website", "docs", "review", "pytrail.md"), "chapter"),
])
def test_pace_table_is_current(path, column):
    # grading.md (by week) and the assignment page (by chapter number) list some levels, and the score
    # once they're done; together the rows cover every level once
    with open(os.path.join(HERE, path), encoding="utf-8") as file:
        rows = re.findall(r"^\| [^|]+ \| ([\d–, ]+?) +\| (\d+) +\| (\d+) +\| (\d+) +\|$", file.read(), re.M)
    levels = grader.LEVELS
    chapters = list(dict.fromkeys(level["chapter"] for level in levels))
    numbered = [level["week"] if column == "week" else chapters.index(level["chapter"]) + 1
                for level in levels]
    seen: list[int] = []
    done = 0
    for listed, count, total, score in rows:
        numbers = set()
        for part in listed.split(","):
            first, _, last = part.strip().partition("–")
            numbers |= set(range(int(first), int(last or first) + 1))
        seen += numbers
        new = sum(n in numbers for n in numbered)
        done += new
        assert int(count) == new, f"redo the table in {path}; the level counts changed"
        assert int(total) == done
        assert int(score) == round(done * grader.TOTAL / len(levels))
    assert sorted(seen) == sorted(set(numbered)) and done == len(levels)


def test_renamed_levels_keep_their_credit(data):
    # A file from before a level was renamed still counts, under the level's old id
    level = dict(LEVELS[0], id="new-name", formerly=[LEVELS[0]["id"]])
    assert grader.achievement(data, [level] + LEVELS[1:])[0] == len(LEVELS)


def test_published_zip_is_current():
    # Rebuild the zip (see docs/grading.md) whenever the grader or the levels change
    path = os.path.join(HERE, "..", "..", "website", "docs", "graders", "autograder_pytrail.zip")
    with zipfile.ZipFile(path) as published:
        for name in ("test_pytrail.py", "levels.json"):
            with open(os.path.join(HERE, "grader", name), "rb") as file:
                assert published.read(name) == file.read(), f"the published zip has an old {name}"
