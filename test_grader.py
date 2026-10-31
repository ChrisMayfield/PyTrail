"""Check the autograder's scoring on variations of the sample progress file.

grader/python-refresher.json was exported by the app itself (after solving
every level in a browser), so it also checks that Python computes the same
checksum as the app's JavaScript.
"""

import copy
import importlib.util
import os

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
    assert grader.achievement(data, LEVELS)[0] == grader.ACHIEVEMENT
    assert grader.effort(data, LEVELS)[0] == grader.EFFORT
    assert grader.concerns(data, LEVELS, "lovelaam") == []
    assert grader.concerns(data, LEVELS, "") == []


def test_half_finished(data):
    for level in LEVELS[::2]:
        del data["levels"][level["id"]]
    half = len(LEVELS[1::2]) / len(LEVELS)
    assert grader.achievement(signed(data), LEVELS)[0] == round(grader.ACHIEVEMENT * half, 2)
    assert grader.effort(data, LEVELS)[0] == round(grader.EFFORT * half, 2)
    assert grader.concerns(data, LEVELS, "lovelaam") == []


def test_show_me_is_partial_credit(data):
    for record in data["levels"].values():
        record["result"] = "shown"
    signed(data)
    assert grader.achievement(data, LEVELS)[0] == grader.ACHIEVEMENT * grader.SHOWN_CREDIT
    assert any("Show me" in c for c in grader.concerns(data, LEVELS, "lovelaam"))


def test_unfinished_levels_still_earn_effort(data):
    for record in data["levels"].values():
        record["result"] = "unfinished"
    signed(data)
    assert grader.achievement(data, LEVELS)[0] == 0
    assert grader.effort(data, LEVELS)[0] == grader.EFFORT


def test_unknown_levels_are_ignored(data):
    data["levels"]["retired-level"] = {"result": "solved", "tries": 1, "active_seconds": 60}
    signed(data)
    assert grader.achievement(data, LEVELS)[0] == grader.ACHIEVEMENT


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


def test_max_week(data):
    early = grader.scored(LEVELS, 3)
    assert early and all(level["week"] <= 3 for level in early)
    assert len(early) < len(LEVELS)
    assert grader.scored(LEVELS, 99) == LEVELS
    # Finishing only the early levels is full credit for an early assignment
    keep = {level["id"] for level in early}
    data["levels"] = {k: v for k, v in data["levels"].items() if k in keep}
    signed(data)
    assert grader.achievement(data, early)[0] == grader.ACHIEVEMENT
    assert grader.achievement(data, LEVELS)[0] < grader.ACHIEVEMENT
