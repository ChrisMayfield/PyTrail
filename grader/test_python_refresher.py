"""Grade a Python Refresher progress file.

Students download python-refresher.json from the app (Progress, then Download
progress file) and submit it. The score has two parts: achievement, for the
levels they finished, and effort, for the levels they really worked on. A third
check reports anything unusual about the file; it is worth no points, and the
instructor decides what, if anything, to do about it.

The assignment is worth TOTAL points. Achievement is 1 point for each level
solved (SHOWN_CREDIT for Show me), which is easy for students to follow, and
effort is worth the rest, scored as the share of the levels worked on. With 125
levels, that is 125 points for achievement and 75 for effort; if levels are
added or removed, effort's share changes and the total stays the same.
Students resubmit as they go, and the course sets the minimum score they need
by each quiz, so the autograder never needs rebuilding for a new week.

levels.json lists every level, with its week, and is written by ../build.py.
Levels in the progress file that aren't in it are ignored, and levels missing
from the progress file count as unfinished.
"""

import hashlib
import json
import os
from datetime import datetime

from jmu_pytest_utils.decorators import required, weight
from jmu_pytest_utils.meta import get_username

SUBMISSION_FILES = ["python-refresher.json"]
ADDITIONAL_FILES = ["levels.json"]

HERE = os.path.dirname(os.path.abspath(__file__))
SALT = "cs149:python-refresher:v1"  # must match app.js

TOTAL = 200         # points for the assignment: 1 per level solved, and the rest for effort
SHOWN_CREDIT = 0.5  # points for a level finished with Show me (instead of 1)
MIN_SECONDS = 10    # active time for a level to count as worked on
FAST_SECONDS = 5    # finishing a level faster than this is unusual...
FAST_SHARE = 0.25   # ...for more than this share of the finished levels
SHOWN_SHARE = 0.5   # using Show me for more than this share is unusual


def load(name):
    """Read a JSON file from the grader's folder.

    Args:
        name (str): File name.

    Returns:
        object: The parsed JSON.
    """
    with open(os.path.join(HERE, name), encoding="utf-8") as file:
        return json.load(file)


def checksum(data):
    """Compute the checksum the app writes into a progress file.

    Args:
        data (dict): The progress file, with or without its checksum.

    Returns:
        str: The first 16 hex digits of the salted SHA-256.
    """
    rest = {key: value for key, value in data.items() if key != "checksum"}
    text = SALT + json.dumps(rest, separators=(",", ":"), ensure_ascii=False)
    return hashlib.sha256(text.encode()).hexdigest()[:16]


def problem(data):
    """Check that the data is a Python Refresher progress file.

    Args:
        data (object): The parsed JSON.

    Returns:
        str: What is wrong with it, or "" if nothing is.
    """
    if not isinstance(data, dict) or data.get("app") != "python-refresher":
        return "This isn't a Python Refresher progress file. Download it again with Progress, then Download progress file."
    if not isinstance(data.get("levels"), dict):
        return "This progress file has no levels in it. Download it again with Progress, then Download progress file."
    return ""


def records(data, levels):
    """Pair each level to be scored with the student's record of it.

    Args:
        data (dict): The progress file.
        levels (list): The levels to score, from levels.json.

    Returns:
        list: (level, record) pairs, where record is {} for a level never opened.
    """
    saved = data["levels"]
    return [(level, saved.get(level["id"]) if isinstance(saved.get(level["id"]), dict) else {})
            for level in levels]


def achievement(data, levels):
    """Score the levels finished: 1 point each, or SHOWN_CREDIT for a level finished with Show me.

    Args:
        data (dict): The progress file.
        levels (list): The levels to score.

    Returns:
        tuple: The score out of len(levels), and feedback to show.
    """
    credit = 0
    solved = shown = 0
    chapters = {}
    for level, record in records(data, levels):
        result = record.get("result")
        done = chapters.setdefault(level["chapter"], [0, 0])
        done[1] += 1
        if result == "solved":
            solved += 1
            credit += 1
            done[0] += 1
        elif result == "shown":
            shown += 1
            credit += SHOWN_CREDIT
            done[0] += 1
    score = round(credit, 2)
    weeks = sorted({level["week"] for level in levels})
    lines = [f"This assignment counts the {len(levels)} levels from Weeks {weeks[0]}–{weeks[-1]}.",
             f"Solved {solved} of {len(levels)} levels, and finished {shown} more with Show me "
             f"(worth {SHOWN_CREDIT:g} point each).", ""]
    lines += [f"{n}. {title}: {done} of {total}"
              for n, (title, (done, total)) in enumerate(chapters.items(), 1)]
    return score, "\n".join(lines)


def effort(data, levels):
    """Score the levels worked on: at least one attempt and MIN_SECONDS of active time.

    Args:
        data (dict): The progress file.
        levels (list): The levels to score.

    Returns:
        tuple: The score out of effort_points(levels), and feedback to show.
    """
    worked = 0
    seconds = attempts = 0
    for _, record in records(data, levels):
        tries = record.get("tries", 0)
        active = record.get("active_seconds", 0)
        attempts += tries
        seconds += active
        if tries >= 1 and active >= MIN_SECONDS:
            worked += 1
    days = len(data.get("days", []))
    score = round(effort_points(levels) * worked / len(levels), 2)
    lines = [
        f"Worked on {worked} of {len(levels)} levels (at least one attempt and {MIN_SECONDS} seconds of active time).",
        f"In all: {attempts} attempts, {round(seconds / 60)} minutes of active time, on {days} "
        f"{'day' if days == 1 else 'days'}.",
    ]
    return score, "\n".join(lines)


def effort_points(levels):
    """Compute the points for effort: whatever achievement leaves of the total.

    Args:
        levels (list): The levels to score.

    Returns:
        int: TOTAL minus one point per level.
    """
    return TOTAL - len(levels)


def concerns(data, levels, username):
    """List anything unusual about a progress file.

    Args:
        data (dict): The progress file.
        levels (list): The levels to score.
        username (str): The submitter's eID, or "" when running offline.

    Returns:
        list: One sentence per concern; empty if there are none.
    """
    found = []
    if data.get("checksum") != checksum(data):
        found.append("The file was changed after the app wrote it (its checksum doesn't match).")
    eid = str(data.get("student", {}).get("eid", "")).lower()
    if not eid:
        found.append("The file has no eID in it.")
    elif username and eid != username.lower():
        found.append(f"The file belongs to {eid}, but it was submitted by {username}.")

    finished = [record for _, record in records(data, levels) if record.get("result") in ("solved", "shown")]
    if finished:
        fast = sum(1 for record in finished if record.get("active_seconds", 0) < FAST_SECONDS)
        if fast > FAST_SHARE * len(finished):
            found.append(f"{fast} of the {len(finished)} finished levels took less than {FAST_SECONDS} seconds of active time.")
        shown = sum(1 for record in finished if record.get("result") == "shown")
        if shown > SHOWN_SHARE * len(finished):
            found.append(f"{shown} of the {len(finished)} finished levels were finished with Show me.")

    count = out_of_order(data, levels)
    if count:
        found.append(f"{count} levels have times that are out of order.")
    return found


def out_of_order(data, levels):
    """Count the levels whose times don't make sense.

    A level is opened, then finished, then exported, and the times of its
    attempts only go up.

    Args:
        data (dict): The progress file.
        levels (list): The levels to score.

    Returns:
        int: How many levels have times out of order (or unreadable).
    """
    count = 0
    for _, record in records(data, levels):
        times = [t for t in (record.get("first_seen"), record.get("finished"), data.get("exported")) if t]
        steps = [attempt.get("t", 0) for attempt in record.get("attempts", [])]
        try:
            stamps = [datetime.fromisoformat(t.replace("Z", "+00:00")) for t in times]
        except (AttributeError, ValueError):
            count += 1
            continue
        if stamps != sorted(stamps) or steps != sorted(steps):
            count += 1
    return count


SCORED = load("levels.json")  # the weights below depend on how many levels there are


@required()
@weight(0)
def test_file():
    """Progress file"""
    data = load("python-refresher.json")
    message = problem(data)
    assert not message, message
    student = data.get("student", {})
    test_file.output = (f"Progress for {student.get('name') or '(no name)'} ({student.get('eid') or 'no eID'}), "
                        f"downloaded {str(data.get('exported', '?'))[:10]}.")


@weight(len(SCORED))
def test_achievement():
    """Achievement: levels finished"""
    score, text = achievement(load("python-refresher.json"), SCORED)
    test_achievement.score = score
    test_achievement.output = text


@weight(effort_points(SCORED))
def test_effort():
    """Effort: levels worked on"""
    score, text = effort(load("python-refresher.json"), SCORED)
    test_effort.score = score
    test_effort.output = text


@weight(0)
def test_concerns():
    """File checks"""
    username = get_username(default="")
    found = concerns(load("python-refresher.json"), SCORED, username)
    test_concerns.output = "\n".join(found) if found else "No problems found."
