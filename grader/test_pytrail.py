"""Grade a PyTrail progress file.

Achievement is the share of levels solved (with SHOWN_CREDIT for Show me), and
effort is the share of levels worked on. By default, achievement is worth 1 point
per level, and effort a fourth of that. settings.json can change both, and choose
which chapters and levels count. A third check lists anything unusual about the
file, for the instructor; it is worth no points. See ../docs/grading.md for how to
use this in a course.

levels.json, written by ../build.py, lists the levels and their version. A level
renamed since the file was made is found by its old id (formerly); other levels in
the file that aren't listed are ignored, and listed levels missing from the file
count as unfinished.
"""

import hashlib
import json
import math
import os
from datetime import datetime

import pytest
from jmu_pytest_utils.decorators import required, weight

SUBMISSION_FILES = ["pytrail.json"]
ADDITIONAL_FILES = ["levels.json", "settings.json"]

HERE = os.path.dirname(os.path.abspath(__file__))
SALT = "cs149:pytrail:v1"  # must match app.js

SHOWN_CREDIT = 0.5  # credit for a level finished with Show me (instead of 1)
MIN_SECONDS = 10    # active time for a level to count as worked on
FAST_SECONDS = 5    # finishing a level faster than this is unusual...
FAST_SHARE = 0.25   # ...for more than this share of the finished levels
SHOWN_SHARE = 0.5   # using Show me for more than this share is unusual
TYPED_PER_SEC = 10  # typing a correct answer faster than this (in characters per second
TYPED_MIN = 40      # of active time, for an answer at least this long) is unusual
PASTED_MIN = 20     # pasting at least this many characters into a level is unusual...
PASTED_SHARE = 0.5  # ...when they make up at least this share of the correct answer
# What settings.json can change
DEFAULTS = {"achievement": "auto", "effort": "auto", "count": "all", "except": []}
TYPED_TYPES = ("write", "fill", "predict")  # levels answered by typing (the others by clicking)


def same_email(email):
    """Put an email address in the form used for comparing, as the app does.

    Args:
        email (object): An email address, or something missing.

    Returns:
        str: The address, trimmed and in lowercase. @jmu.edu and @dukes.jmu.edu stay
        different, since faculty have one and students the other.
    """
    return str(email or "").strip().lower()


def submitter_email():
    """Read the submitter's email address from Gradescope's metadata.

    Returns:
        str: The address, or "" when running offline.
    """
    try:
        with open("/autograder/submission_metadata.json", encoding="utf-8") as file:
            return json.load(file)["users"][0]["email"]
    except (OSError, KeyError, IndexError, ValueError):
        return ""


def load(name):
    """Read a JSON file from the grader's folder.

    Args:
        name (str): File name.

    Returns:
        object: The parsed JSON.
    """
    with open(os.path.join(HERE, name), encoding="utf-8") as file:
        return json.load(file)


def read_settings(text):
    """Read the teacher's settings, and check them.

    Args:
        text (str): The contents of settings.json.

    Returns:
        dict: Every setting, with the default for any that was left out.

    Raises:
        ValueError: If there is a mistake, with a message for the teacher.
    """
    try:
        given = json.loads(text)
    except ValueError as error:
        raise ValueError(f"it isn't valid JSON ({error}).") from None
    if not isinstance(given, dict):
        raise ValueError("the settings must be inside one pair of { }.")
    for name in given:
        if name not in DEFAULTS:
            raise ValueError(f'there is no setting named "{name}". The settings are {", ".join(DEFAULTS)}.')
    settings = {**DEFAULTS, **given}
    for name, least in (("achievement", 1), ("effort", 0)):
        value = settings[name]
        # type() and not isinstance(), since True is an int
        if value != "auto" and (type(value) is not int or value < least):
            raise ValueError(f'"{name}" is {json.dumps(value)}, but it must be "auto" or a whole number, '
                             f"at least {least}.")
    for name in ("count", "except"):
        if not isinstance(settings[name], list) and (name, settings[name]) != ("count", "all"):
            raise ValueError(f'"{name}" is {json.dumps(settings[name])}, but it must be a list of ids in [ ]'
                             + (', or "all".' if name == "count" else "."))
    return settings


def choose_levels(settings, outline):
    """Choose the levels to score.

    Args:
        settings (dict): The settings, from read_settings().
        outline (dict): The contents of levels.json.

    Returns:
        list: The levels in "count" but not in "except", in their usual order.

    Raises:
        ValueError: If an id doesn't exist, or there are no levels left.
    """
    found = {chapter["id"]: set() for chapter in outline["chapters"]}   # the levels that each id stands for
    for level in outline["levels"]:
        found[level["chapter"]].add(level["id"])
        for level_id in [level["id"], *level.get("formerly", [])]:
            found[level_id] = {level["id"]}

    def chosen(name):
        ids = set()
        for item in settings[name]:
            if not isinstance(item, str) or item not in found:
                raise ValueError(f'"{name}" has {json.dumps(item)}, which isn\'t the id of a chapter or level.')
            ids |= found[item]
        return ids

    everything = {level["id"] for level in outline["levels"]}
    count = (everything if settings["count"] == "all" else chosen("count")) - chosen("except")
    if not count:
        raise ValueError('"count" and "except" leave no levels to score.')
    return [level for level in outline["levels"] if level["id"] in count]


def load_settings(outline, name="settings.json"):
    """Read the settings file, if there is one.

    A mistake is returned, not raised, because an error while this file is loading
    would show up on Gradescope as a traceback.

    Args:
        outline (dict): The contents of levels.json.
        name (str): File name.

    Returns:
        tuple: The settings (the defaults, if there is a mistake), the levels to score, and
        the mistake or "".
    """
    try:
        with open(os.path.join(HERE, name), encoding="utf-8-sig") as file:   # Notepad may add a BOM
            settings = read_settings(file.read())
        return settings, choose_levels(settings, outline), ""
    except FileNotFoundError:
        return dict(DEFAULTS), outline["levels"], ""
    except ValueError as error:
        return dict(DEFAULTS), outline["levels"], str(error)


def points(settings, levels):
    """Decide how many points achievement and effort are worth.

    Args:
        settings (dict): The settings, from read_settings().
        levels (list): The levels to score.

    Returns:
        tuple: The points for achievement and for effort, which are whole numbers.
    """
    achieved, worked = settings["achievement"], settings["effort"]
    if achieved == "auto":
        achieved = len(levels)
    if worked == "auto":
        worked = math.ceil(achieved / 4)
    return achieved, worked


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
    """Check that the data is a PyTrail progress file.

    Args:
        data (object): The parsed JSON.

    Returns:
        str: What is wrong with it, or "" if nothing is.
    """
    if not isinstance(data, dict) or data.get("app") != "pytrail":
        return "This isn't a PyTrail progress file. In PyTrail, open Your data, and click Download progress."
    if not isinstance(data.get("levels"), dict):
        return "This progress file has no levels in it. In PyTrail, open Your data, and click Download progress."
    return ""


def records(data, levels):
    """Pair each level to be scored with the student's record of it.

    Args:
        data (dict): The progress file.
        levels (list): The levels to score.

    Returns:
        list: (level, record) pairs, where record is {} for a level never opened.
    """
    pairs = []
    for level in levels:
        record = {}
        for level_id in [level["id"], *level.get("formerly", [])]:
            if isinstance(data["levels"].get(level_id), dict):
                record = data["levels"][level_id]
                break
        pairs.append((level, record))
    return pairs


def achievement(data, levels, worth):
    """Score the levels finished, with SHOWN_CREDIT for a level finished with Show me.

    Args:
        data (dict): The progress file.
        levels (list): The levels to score.
        worth (int): The points for solving every level.

    Returns:
        tuple: The score, and feedback to show.
    """
    solved = shown = 0
    chapters = {}
    for level, record in records(data, levels):
        result = record.get("result")
        done = chapters.setdefault(level["chapter"], [0, 0, 0])
        done[1] += 1
        if result == "solved":
            solved += 1
            done[0] += 1
        elif result == "shown":
            shown += 1
            done[0] += 1
            done[2] += 1
    score = round(worth * (solved + shown * SHOWN_CREDIT) / len(levels), 2)
    lines = [f"This assignment counts {len(levels)} {'level' if len(levels) == 1 else 'levels'}.",
             f"Solved {solved} of {len(levels)} levels, and finished {shown} more with Show me "
             f"(worth {SHOWN_CREDIT:.0%} as much).", ""]
    for n, chapter in enumerate(OUTLINE["chapters"], 1):   # with its usual number, even if others don't count
        if chapter["id"] in chapters:
            done, total, by_show_me = chapters[chapter["id"]]
            lines.append(f"{n}. {chapter['title']}: {done} of {total}"
                         + (f" ({by_show_me} with Show me)" if by_show_me else ""))
            lines += which_count(chapter["id"], levels)
    return score, "\n".join(lines)


def which_count(chapter, levels):
    """Say which levels of a chapter count, if some of them don't.

    Args:
        chapter (str): The chapter's id.
        levels (list): The levels to score.

    Returns:
        list: One line naming the levels that count or the ones that don't, whichever are
        fewer; empty if the whole chapter counts.
    """
    ids = {level["id"] for level in levels}
    count, others = [], []
    for level in OUTLINE["levels"]:
        if level["chapter"] == chapter:
            (count if level["id"] in ids else others).append(level["title"])
    if not others:
        return []
    if len(others) < len(count):
        return ["    Doesn't count: " + "; ".join(others)]
    return ["    Counts only: " + "; ".join(count)]


def effort(data, levels, worth):
    """Score the levels worked on: at least one attempt and MIN_SECONDS of active time.

    Args:
        data (dict): The progress file.
        levels (list): The levels to score.
        worth (int): The points for working on every level.

    Returns:
        tuple: The score, and feedback to show.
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
    score = round(worth * worked / len(levels), 2)
    lines = [
        f"Worked on {worked} of {len(levels)} levels (at least one attempt and {MIN_SECONDS} seconds of active time).",
        f"In all: {attempts} attempts, {round(seconds / 60)} minutes of active time, on {days} "
        f"{'day' if days == 1 else 'days'}.",
    ]
    return score, "\n".join(lines)


def concerns(data, levels, submitter):
    """List anything unusual about a progress file.

    Args:
        data (dict): The progress file.
        levels (list): The levels to score.
        submitter (str): The submitter's email address, or "" when running offline.

    Returns:
        list: One sentence per concern; empty if there are none.
    """
    found = []
    if data.get("checksum") != checksum(data):
        found.append("The file was changed after the app wrote it (its checksum doesn't match).")
    email = same_email(data.get("student", {}).get("email"))
    if not email:
        found.append("The file has no email in it.")
    elif submitter and email != same_email(submitter):
        found.append(f"The file belongs to {email}, but it was submitted by {submitter}.")

    finished = [record for _, record in records(data, levels) if record.get("result") in ("solved", "shown")]
    if finished:
        fast = sum(1 for record in finished if record.get("active_seconds", 0) < FAST_SECONDS)
        if fast > FAST_SHARE * len(finished):
            found.append(f"{fast} of the {len(finished)} finished levels took less than {FAST_SECONDS} seconds of active time.")
        shown = sum(1 for record in finished if record.get("result") == "shown")
        if shown > SHOWN_SHARE * len(finished):
            found.append(f"{shown} of the {len(finished)} finished levels were finished with Show me.")

    fast, pasted = typed_too_fast(data, levels), pasted_answers(data, levels)
    if fast:
        found.append(f"{fast} finished {were(fast)} answered faster than "
                     f"{TYPED_PER_SEC} characters per second of active time.")
    if pasted:
        found.append(f"{pasted} finished {were(pasted)} answered "
                     f"mostly by pasting.")
    found += loaded_from_others(data, levels, email)
    found += finished_under_other_emails(data, levels, email)
    count = out_of_order(data, levels)
    if count:
        found.append(f"{count} {'level has' if count == 1 else 'levels have'} times that are out of order.")
    return found


def were(n):
    """Choose the words that follow a count of levels.

    Args:
        n (int): How many levels.

    Returns:
        str: "level was" or "levels were".
    """
    return "level was" if n == 1 else "levels were"


def nonblank(text):
    """Count the characters in text, not counting whitespace.

    Args:
        text (object): The text.

    Returns:
        int: How many characters aren't spaces, tabs, or newlines.
    """
    return sum(1 for char in str(text) if not char.isspace())


def typed(level, answer):
    """Count the characters a student had to type for an answer.

    Whitespace doesn't count (the editor indents by itself), nor does a Write level's
    starter code. Fill levels, and Predict levels with items, save their answers as a
    JSON list of what was typed in each box.

    Args:
        level (dict): The level, from levels.json.
        answer (str): The answer, as saved in an attempt.

    Returns:
        int: The characters typed, or 0 for a level answered by clicking.
    """
    if level.get("type") not in TYPED_TYPES:
        return 0
    if level["type"] == "write":
        return max(0, nonblank(answer) - nonblank(level.get("starter", "")))
    try:
        boxes = json.loads(answer)
    except ValueError:
        boxes = None
    if isinstance(boxes, list):
        return sum(nonblank(box) for box in boxes if box is not None)
    return nonblank(answer)


def correct_answer(record):
    """Find the attempt that finished a level.

    Args:
        record (dict): The level's record in the progress file.

    Returns:
        dict: The first correct attempt, or {} if there is none.
    """
    attempts = record.get("attempts", [])
    return next((a for a in attempts if isinstance(a, dict) and a.get("ok")), {})


def typed_too_fast(data, levels):
    """Count the finished levels whose correct answer came in faster than anyone types.

    Each attempt records the level's active seconds so far ("t"), which includes reading
    the lesson, so this is the slowest the answer could have been typed.

    Args:
        data (dict): The progress file.
        levels (list): The levels to score.

    Returns:
        int: How many levels had TYPED_MIN or more characters typed faster than TYPED_PER_SEC.
    """
    count = 0
    for level, record in records(data, levels):
        attempt = correct_answer(record)
        chars = typed(level, attempt.get("answer", ""))
        seconds = attempt.get("t", 0) if isinstance(attempt.get("t"), (int, float)) else 0
        if chars >= TYPED_MIN and chars > TYPED_PER_SEC * max(seconds, 1):
            count += 1
    return count


def pasted_answers(data, levels):
    """Count the finished levels whose correct answer was mostly pasted in.

    The app records "pasted": the characters (not counting whitespace) pasted or dropped
    into a level's answer before it was finished. Files from before the app did this
    don't have it. Levels answered by clicking don't count, though one may have pastes from
    before its type changed.

    Args:
        data (dict): The progress file.
        levels (list): The levels to score.

    Returns:
        int: How many levels had PASTED_MIN or more characters pasted, at least PASTED_SHARE of the answer.
    """
    count = 0
    for level, record in records(data, levels):
        if level.get("type") not in TYPED_TYPES:
            continue
        pasted = record.get("pasted", 0) if isinstance(record.get("pasted"), (int, float)) else 0
        attempt = correct_answer(record)
        if attempt and pasted >= PASTED_MIN and pasted >= PASTED_SHARE * typed(level, attempt.get("answer", "")):
            count += 1
    return count


def loaded_from_others(data, levels, email):
    """Describe the levels that were uploaded from a file belonging to someone else.

    When a progress file is uploaded, the app marks each level it takes from the file with
    "load", an index into the file's "loads" list of sources (email and browser).

    Args:
        data (dict): The progress file.
        levels (list): The levels to score.
        email (str): The email of the progress file, from same_email().

    Returns:
        list: One sentence per other source; empty if there are none.
    """
    loads = data.get("loads") if isinstance(data.get("loads"), list) else []
    counts = {}
    for _, record in records(data, levels):
        index = record.get("load")
        if isinstance(index, int) and 0 <= index < len(loads):
            source = same_email(loads[index].get("email"))
            if source != email:
                counts[source] = counts.get(source, 0) + 1
    return [f"{n} {were(n)} uploaded from a file "
            + (f"belonging to {source}." if source else "with no email.")
            for source, n in counts.items()]


def finished_under_other_emails(data, levels, email):
    """Describe the levels that were finished while the app had a different email.

    The app records each change of email, with its time, in "emails". A level done in
    this browser (one without a "load" mark) belongs to whichever email was set when it
    was finished; levels finished before any email was entered aren't counted.

    Args:
        data (dict): The progress file.
        levels (list): The levels to score.
        email (str): The email of the progress file, from same_email().

    Returns:
        list: One sentence per other email; empty if there are none.
    """
    history = [e for e in data.get("emails", []) if isinstance(e, dict) and e.get("at")]
    history.sort(key=lambda e: e["at"])
    counts = {}
    for _, record in records(data, levels):
        finished = record.get("finished")
        if not finished or "load" in record:
            continue
        then = ""
        for change in history:   # the last change at or before the level was finished
            if change["at"] <= finished:
                then = same_email(change.get("email"))
        if then and then != email:
            counts[then] = counts.get(then, 0) + 1
    return [f"{n} {were(n)} finished while the email was {other}."
            for other, n in counts.items()]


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


OUTLINE = load("levels.json")
SETTINGS, LEVELS, MISTAKE = load_settings(OUTLINE)   # LEVELS has only the ones that count
ACHIEVEMENT, EFFORT = points(SETTINGS, LEVELS)


@required()
@weight(0)
def test_file():
    """Progress file"""
    if MISTAKE:
        pytest.fail(f"The autograder's settings.json has a mistake: {MISTAKE}\n"
                    "If you are a student, please tell your instructor.", pytrace=False)
    data = load("pytrail.json")
    message = problem(data)
    assert not message, message
    student = data.get("student", {})
    submitter = submitter_email()
    test_file.output = (f"Progress for {student.get('name') or '(no name)'} ({student.get('email') or 'no email'}), "
                        f"downloaded {str(data.get('exported', '?'))[:10]}"
                        + (f" while signed in with Google as {student['google']}" if student.get("google") else "")
                        + (f", and submitted by {submitter}." if submitter else "."))
    if data.get("version") != OUTLINE["version"]:
        test_file.output += ("\nThis file was made with an older version of the levels. Reload the app to get "
                             "any new levels, and download your progress file again before you next submit.")


@weight(ACHIEVEMENT)
def test_achievement():
    """Achievement: levels finished"""
    score, text = achievement(load("pytrail.json"), LEVELS, ACHIEVEMENT)
    test_achievement.score = score
    test_achievement.output = text


@weight(EFFORT)
def test_effort():
    """Effort: levels worked on"""
    score, text = effort(load("pytrail.json"), LEVELS, EFFORT)
    test_effort.score = score
    test_effort.output = text


@weight(0)
def test_concerns():
    """File checks"""
    found = concerns(load("pytrail.json"), LEVELS, submitter_email())
    test_concerns.output = "\n".join(found) if found else "No problems found."
