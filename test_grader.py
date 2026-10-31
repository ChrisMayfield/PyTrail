"""Check the autograder's scoring on variations of the sample progress file.

grader/python-refresher.json was exported by the app itself (after solving
every level in a browser), so it also checks that Python computes the same
checksum as the app's JavaScript.
"""

import copy
import importlib.util
import os
import re

import pytest

HERE = os.path.dirname(os.path.abspath(__file__))
SPEC = importlib.util.spec_from_file_location("grader", os.path.join(HERE, "grader", "test_python_refresher.py"))
grader = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(grader)

SAMPLE = grader.load("python-refresher.json")
# Levels added since the sample was made would count as unfinished, so score only the ones in it
LEVELS = [level for level in grader.load("levels.json") if level["id"] in SAMPLE["levels"]]


def signed(data):
    # The data with a fresh checksum, as the app would write it
    data["checksum"] = grader.checksum(data)
    return data


@pytest.fixture
def data():
    return copy.deepcopy(SAMPLE)


def test_checksum_matches_the_app():
    assert grader.checksum(SAMPLE) == SAMPLE["checksum"]


def test_sample_is_large_enough():
    assert len(LEVELS) >= 80


def test_full_credit(data):
    assert grader.problem(data) == ""
    assert grader.achievement(data, LEVELS)[0] == len(LEVELS)
    assert grader.effort(data, LEVELS)[0] == grader.TOTAL - len(LEVELS)
    assert grader.concerns(data, LEVELS, "lovelaam") == []
    assert grader.concerns(data, LEVELS, "") == []


def test_half_finished(data):
    for level in LEVELS[::2]:
        del data["levels"][level["id"]]
    kept = len(LEVELS[1::2])
    assert grader.achievement(signed(data), LEVELS)[0] == kept
    assert grader.effort(data, LEVELS)[0] == round(grader.effort_points(LEVELS) * kept / len(LEVELS), 2)
    assert grader.concerns(data, LEVELS, "lovelaam") == []


def test_show_me_is_partial_credit(data):
    for record in data["levels"].values():
        record["result"] = "shown"
    signed(data)
    assert grader.achievement(data, LEVELS)[0] == len(LEVELS) * grader.SHOWN_CREDIT
    assert any("Show me" in c for c in grader.concerns(data, LEVELS, "lovelaam"))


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
    assert any("checksum" in c for c in grader.concerns(data, LEVELS, "lovelaam"))


def test_someone_elses_file(data):
    assert any("submitted by" in c for c in grader.concerns(data, LEVELS, "turinga"))
    data["student"]["eid"] = ""
    assert any("no eID" in c for c in grader.concerns(signed(data), LEVELS, "turinga"))


def test_too_fast(data):
    for record in data["levels"].values():
        record["active_seconds"] = 2
        for attempt in record["attempts"]:
            attempt["t"] = 1
    signed(data)
    assert grader.effort(data, LEVELS)[0] == 0
    assert any("less than" in c for c in grader.concerns(data, LEVELS, "lovelaam"))


def test_times_out_of_order(data):
    first = next(iter(data["levels"].values()))
    first["finished"] = "2020-01-01T00:00:00Z"
    assert any("out of order" in c for c in grader.concerns(signed(data), LEVELS, "lovelaam"))


@pytest.mark.parametrize("bad", [[], {"app": "css-diner", "levels": {}}, {"app": "python-refresher"}])
def test_not_a_progress_file(bad):
    assert grader.problem(bad)


def test_total():
    assert len(grader.SCORED) + grader.effort_points(grader.SCORED) == grader.TOTAL == 200
    assert grader.effort_points(grader.SCORED) > 0


def test_total_doesnt_depend_on_the_number_of_levels(data):
    # 1 point per level either way, and effort takes up the rest, as if levels had been removed
    fewer = LEVELS[:50]
    assert grader.achievement(data, fewer)[0] == 50
    assert grader.achievement(data, fewer)[0] + grader.effort(data, fewer)[0] == grader.TOTAL


def test_docs_table_is_current():
    # docs/grading.md lists the score for finishing every level taught before each quiz
    with open(os.path.join(HERE, "docs", "grading.md"), encoding="utf-8") as file:
        rows = re.findall(r"^\| Quiz \d \| [\d–]+ \| (\d+) \| ([\d.]+) \|$", file.read(), re.M)
    levels = grader.load("levels.json")
    total = grader.TOTAL
    for weeks, (count, score) in zip((3, 5, 8, 10, 12), rows):
        expected = sum(level["week"] <= weeks for level in levels)
        assert int(count) == expected, "rerun the table in docs/grading.md; the level counts changed"
        assert float(score) == round(expected * total / len(levels), 1)
    assert len(rows) == 5


def test_partway_through_the_course(data):
    # A student who has finished the levels through Week 3 earns 1.6 points for each of them
    early = {level["id"] for level in LEVELS if level["week"] <= 3}
    data["levels"] = {k: v for k, v in data["levels"].items() if k in early}
    signed(data)
    score = grader.achievement(data, LEVELS)[0] + grader.effort(data, LEVELS)[0]
    total = grader.TOTAL
    assert abs(score - len(early) * total / len(LEVELS)) < 0.02
