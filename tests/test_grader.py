"""Check the autograder's scoring on variations of the sample progress file.

grader/pytrail.json was exported by the app itself (after solving
every level in a browser), so it also checks that Python computes the same
checksum as the app's JavaScript.
"""

import copy
import importlib.util
import json
import os
import re

import pytest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SPEC = importlib.util.spec_from_file_location("grader", os.path.join(ROOT, "grader", "test_pytrail.py"))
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


def achievement(data, levels):
    # The score and feedback, with the default points
    return grader.achievement(data, levels, grader.points(grader.DEFAULTS, levels)[0])


def effort_points(levels):
    return grader.points(grader.DEFAULTS, levels)[1]


def effort(data, levels):
    return grader.effort(data, levels, effort_points(levels))


@pytest.fixture
def data():
    return copy.deepcopy(SAMPLE)


def test_checksum_matches_the_app():
    assert grader.checksum(SAMPLE) == SAMPLE["checksum"]


def test_full_credit(data):
    assert grader.problem(data) == ""
    assert achievement(data, LEVELS)[0] == len(LEVELS)
    assert effort(data, LEVELS)[0] == effort_points(LEVELS)
    assert grader.concerns(data, LEVELS, ADA) == []
    assert grader.concerns(data, LEVELS, "") == []


def test_half_finished(data):
    for level in LEVELS[::2]:
        del data["levels"][level["id"]]
    kept = len(LEVELS[1::2])
    assert achievement(signed(data), LEVELS)[0] == kept
    assert effort(data, LEVELS)[0] == round(effort_points(LEVELS) * kept / len(LEVELS), 2)
    assert grader.concerns(data, LEVELS, ADA) == []


def test_show_me_is_partial_credit(data):
    for record in data["levels"].values():
        record["result"] = "shown"
    signed(data)
    assert achievement(data, LEVELS)[0] == len(LEVELS) * grader.SHOWN_CREDIT
    assert any("Show me" in c for c in grader.concerns(data, LEVELS, ADA))


def test_show_me_by_chapter(data):
    first = next(level for level in LEVELS if level["chapter"] == LEVELS[0]["chapter"])
    data["levels"][first["id"]]["result"] = "shown"
    feedback = achievement(signed(data), LEVELS)[1].split("\n")
    total = sum(level["chapter"] == first["chapter"] for level in LEVELS)
    assert f"1. {grader.OUTLINE['chapters'][0]['title']}: {total} of {total} (1 with Show me)" in feedback
    assert not any("Show me)" in line for line in feedback if line.startswith("2. "))


def test_unfinished_levels_still_earn_effort(data):
    for record in data["levels"].values():
        record["result"] = "unfinished"
    signed(data)
    assert achievement(data, LEVELS)[0] == 0
    assert effort(data, LEVELS)[0] == effort_points(LEVELS)


def test_unknown_levels_are_ignored(data):
    data["levels"]["retired-level"] = {"result": "solved", "tries": 1, "active_seconds": 60}
    signed(data)
    assert achievement(data, LEVELS)[0] == len(LEVELS)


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
    assert effort(data, LEVELS)[0] == 0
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
    assert grader.typed({"type": "arrange"}, "for n in nums:\n    print(n)") == 0


def test_pasted_answers(data):
    assert grader.pasted_answers(data, LEVELS) == 0   # the sample has no pastes
    level, record, attempt = first_write(data)
    attempt["answer"] = "y" * 60
    record["pasted"] = 25   # less than half of the answer
    assert grader.pasted_answers(signed(data), LEVELS) == 0
    record["pasted"] = 45
    found = grader.concerns(signed(data), LEVELS, ADA)
    assert "1 finished level was answered mostly by pasting." in found
    # A level that students used to type, and now put in order, isn't counted for an old paste
    levels = [dict(lv, type="arrange") if lv is level else lv for lv in LEVELS]
    assert grader.pasted_answers(data, levels) == 0


def test_loaded_from_someone_else(data):
    data["loads"] = [{"email": ADA, "install": "a1", "at": "2026-11-01T00:00:00Z"},
                     {"email": ALAN, "install": "b2", "at": "2026-11-02T00:00:00Z"}]
    for i, level in enumerate(LEVELS[:3]):
        data["levels"][level["id"]]["load"] = i % 2   # two from the student's own file, one from turinga's
    found = grader.concerns(signed(data), LEVELS, ADA)
    assert found == [f"1 level was uploaded from a file belonging to {ALAN}."]


def test_finished_under_another_email(data):
    # The email was Alan's until noon, then Ada's; three levels were finished in the morning
    data["emails"] = [{"email": ALAN, "at": "2026-11-02T08:00:00Z"}, {"email": ADA, "at": "2026-11-02T12:00:00Z"}]
    for record in data["levels"].values():
        record["finished"] = "2026-11-02T13:00:00Z"
    for level in LEVELS[:3]:
        data["levels"][level["id"]]["finished"] = "2026-11-02T09:00:00Z"
    found = grader.concerns(signed(data), LEVELS, ADA)
    assert f"3 levels were finished while the email was {ALAN}." in found


def test_someone_elses_file_with_the_submitters_email_before(data):
    # Entering the submitter's email at some point doesn't make it the submitter's file
    data["emails"] = [{"email": ALAN, "at": "2026-11-02T08:00:00Z"}, {"email": ADA, "at": "2026-11-02T12:00:00Z"}]
    assert f"The file belongs to {ADA}, but it was submitted by {ALAN}." in grader.concerns(signed(data), LEVELS, ALAN)


def test_feedback_shows_both_emails(monkeypatch):
    monkeypatch.setattr(grader, "submitter_email", lambda: ALAN)
    grader.test_file()
    assert f"({ADA})" in grader.test_file.output and f"submitted by {ALAN}." in grader.test_file.output


def test_google_account_is_shown_but_not_a_concern(data, monkeypatch):
    before = grader.concerns(signed(data), LEVELS, ADA)
    data["student"]["google"] = "ada@gmail.com"
    assert grader.concerns(signed(data), LEVELS, ADA) == before
    monkeypatch.setattr(grader, "load", lambda name: data)
    grader.test_file()
    assert "while signed in with Google as ada@gmail.com" in grader.test_file.output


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


@pytest.mark.parametrize("count, points", [(1, 1), (50, 13), (90, 23), (100, 25)])
def test_points_depend_on_the_number_of_levels(data, count, points):
    # 1 point per level, and a fourth of that for effort, rounded up
    fewer = LEVELS[:count]
    assert achievement(data, fewer)[0] == count
    assert effort(data, fewer)[0] == effort_points(fewer) == points


def test_settings_file_has_the_defaults():
    # So the file in the zip shows every setting, and does the same as having no file
    with open(os.path.join(ROOT, "grader", "settings.json"), encoding="utf-8") as file:
        assert json.load(file) == grader.DEFAULTS
    assert grader.load_settings(grader.OUTLINE, "missing.json") == (grader.DEFAULTS, grader.OUTLINE["levels"], "")


@pytest.mark.parametrize("text, expected", [
    ("{}", (200, 50)),
    ('{"achievement": 80, "effort": 20}', (80, 20)),
    ('{"achievement": 90}', (90, 23)),   # effort is a fourth of the points that were set
    ('{"effort": 50}', (200, 50)),
    ('{"achievement": "auto", "effort": 0}', (200, 0)),
])
def test_points_can_be_set(text, expected):
    assert grader.points(grader.read_settings(text), [{}] * 200) == expected


def test_levels_share_the_points(data):
    # Half of the levels solved is half of the points, however many levels there are
    for level in LEVELS[:100:2]:
        del data["levels"][level["id"]]
    for count in (10, 100):
        assert grader.achievement(data, LEVELS[:count], 80)[0] == 40
        assert grader.effort(data, LEVELS[:count], 20)[0] == 10
        assert grader.effort(data, LEVELS[:count], 0)[0] == 0


@pytest.mark.parametrize("text, message", [
    ('{"efort": 20}', 'no setting named "efort"'),
    ('{"achievement": 0}', '"achievement" is 0'),
    ('{"effort": -5}', '"effort" is -5'),
    ('{"effort": 12.5}', '"effort" is 12.5'),
    ('{"effort": "20"}', '"effort" is "20"'),
    ('{"effort": true}', '"effort" is true'),
    ('{"effort": null}', '"effort" is null'),
    ('{"achievement": 80 "effort": 20}', "isn't valid JSON"),
    ("", "isn't valid JSON"),
    ("[80, 20]", "inside one pair of { }"),
    ('{"count": "values"}', '"count" is "values", but it must be a list'),
    ('{"count": null}', '"count" is null'),
    ('{"except": "all"}', '"except" is "all"'),
    ('{"count": ["values", "valeus"]}', '"count" has "valeus"'),
    ('{"count": [1, 2]}', '"count" has 1,'),
    ('{"except": [["io"]]}', '"except" has ["io"]'),
    ('{"count": []}', "leave no levels"),
    ('{"count": ["values"], "except": ["values"]}', "leave no levels"),
])
def test_mistakes_in_settings(tmp_path, text, message):
    with pytest.raises(ValueError, match=re.escape(message)):
        grader.choose_levels(grader.read_settings(text), grader.OUTLINE)
    path = tmp_path / "settings.json"
    path.write_text(text, encoding="utf-8")
    settings, levels, mistake = grader.load_settings(grader.OUTLINE, str(path))
    assert settings == grader.DEFAULTS and levels == grader.OUTLINE["levels"] and message in mistake


def test_settings_saved_by_notepad(tmp_path):
    path = tmp_path / "settings.json"
    path.write_text('{"effort": 20}', encoding="utf-8-sig")
    settings, _, mistake = grader.load_settings(grader.OUTLINE, str(path))
    assert settings == {**grader.DEFAULTS, "effort": 20} and not mistake


def chosen(**settings):
    return grader.choose_levels({**grader.DEFAULTS, **settings}, grader.OUTLINE)


def finish_new_levels(data):
    # Add a record for each level that is newer than the sample, so that every level is finished
    for level in grader.LEVELS:
        data["levels"].setdefault(level["id"], dict(data["levels"][LEVELS[0]["id"]]))
    return signed(data)


def in_chapters(*ids):
    return [level for level in grader.OUTLINE["levels"] if level["chapter"] in ids]


def test_choosing_levels():
    everything = grader.OUTLINE["levels"]
    assert chosen() == everything
    assert chosen(count=["expr", "values"]) == in_chapters("values", "expr")   # in their usual order
    assert chosen(count=["values", "assign-variable"]) == in_chapters("values")   # and only once
    assert [level["id"] for level in chosen(count=["read-int"])] == ["read-int"]
    assert chosen(**{"except": ["values", "read-int"]}) == [
        level for level in everything if level["chapter"] != "values" and level["id"] != "read-int"]
    assert chosen(count=["io"], **{"except": ["read-int"]}) == in_chapters("io")[1:]


def test_choosing_a_renamed_level():
    level = {**grader.OUTLINE["levels"][0], "id": "new-name", "formerly": ["old-name"]}
    outline = {**grader.OUTLINE, "levels": [level, *grader.OUTLINE["levels"][1:]]}
    assert grader.choose_levels({**grader.DEFAULTS, "count": ["old-name"]}, outline) == [level]


def test_feedback_shows_what_counts(data):
    # A skipped chapter leaves a gap in the numbers, and a chapter that counts in part says which levels do
    titles = {level["id"]: level["title"] for level in grader.OUTLINE["levels"]}
    levels = chosen(count=["values", "expr", "if-even-odd"], **{"except": ["float-roundoff"]})
    score, text = achievement(finish_new_levels(data), levels)
    lines = text.split("\n")
    assert score == len(levels) and lines[0] == f"This assignment counts {len(levels)} levels."
    n = len(in_chapters("values")), len(in_chapters("expr")) - 1
    assert lines[3:] == [
        f"1. Values and variables: {n[0]} of {n[0]}",
        f"3. Expressions: {n[1]} of {n[1]}",
        f"    Doesn't count: {titles['float-roundoff']}",
        "4. Decisions and logic: 1 of 1",
        f"    Counts only: {titles['if-even-odd']}",
    ]


def test_separate_assignments_share_a_file(data):
    # A course can have one assignment for each week: the same file earns credit in each, only for its levels
    finish_new_levels(data)
    for level in in_chapters("io"):
        del data["levels"][level["id"]]
    signed(data)
    week1, week2 = chosen(count=["values"]), chosen(count=["io"])
    assert achievement(data, week1)[0] == len(week1) and achievement(data, week2)[0] == 0
    assert effort(data, week1)[0] == effort_points(week1) and effort(data, week2)[0] == 0
    assert grader.concerns(data, week1, ADA) == grader.concerns(data, week2, ADA) == []


def test_a_mistake_in_settings_stops_the_grading(monkeypatch):
    monkeypatch.setattr(grader, "MISTAKE", "something is wrong.")
    with pytest.raises(pytest.fail.Exception, match="settings.json has a mistake: something is wrong"):
        grader.test_file()


def test_renamed_levels_keep_their_credit(data):
    # A file from before a level was renamed still counts, under the level's old id
    level = dict(LEVELS[0], id="new-name", formerly=[LEVELS[0]["id"]])
    assert achievement(data, [level] + LEVELS[1:])[0] == len(LEVELS)
