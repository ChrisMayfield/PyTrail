"""Grade a PyTrail progress file.

Achievement is 1 point per level solved (SHOWN_CREDIT for Show me), and effort
is worth the rest of TOTAL, as the share of levels worked on. A third check lists
anything unusual about the file, for the instructor; it is worth no points. See
../docs/grading.md for how the course uses this.

levels.json, written by ../build.py, lists the levels and their version. A level
renamed since the file was made is found by its old id (formerly); other levels in
the file that aren't listed are ignored, and listed levels missing from the file
count as unfinished.
"""

import hashlib
import json
import os
from datetime import datetime

from jmu_pytest_utils.decorators import required, weight

SUBMISSION_FILES = ["pytrail.json"]
ADDITIONAL_FILES = ["levels.json"]

HERE = os.path.dirname(os.path.abspath(__file__))
SALT = "cs149:pytrail:v1"  # must match app.js

TOTAL = 200         # points for the assignment: 1 per level solved, and the rest for effort
SHOWN_CREDIT = 0.5  # points for a level finished with Show me (instead of 1)
MIN_SECONDS = 10    # active time for a level to count as worked on
FAST_SECONDS = 5    # finishing a level faster than this is unusual...
FAST_SHARE = 0.25   # ...for more than this share of the finished levels
SHOWN_SHARE = 0.5   # using Show me for more than this share is unusual
TYPED_PER_SEC = 10  # typing a correct answer faster than this (in characters per second
TYPED_MIN = 40      # of active time, for an answer at least this long) is unusual
PASTED_MIN = 20     # pasting at least this many characters into a level is unusual...
PASTED_SHARE = 0.5  # ...when they make up at least this share of the correct answer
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
        return "This isn't a PyTrail progress file. Download it again with Progress, then Download progress file."
    if not isinstance(data.get("levels"), dict):
        return "This progress file has no levels in it. Download it again with Progress, then Download progress file."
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


def achievement(data, levels):
    """Score the levels finished: 1 point each, or SHOWN_CREDIT for a level finished with Show me.

    Args:
        data (dict): The progress file.
        levels (list): The levels to score.

    Returns:
        tuple: The score out of len(levels), and feedback to show.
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
    score = round(solved + shown * SHOWN_CREDIT, 2)
    weeks = sorted({level["week"] for level in levels})
    lines = [f"This assignment counts the {len(levels)} levels from Weeks {weeks[0]}–{weeks[-1]}.",
             f"Solved {solved} of {len(levels)} levels, and finished {shown} more with Show me "
             f"(worth {SHOWN_CREDIT:g} point each).", ""]
    lines += [f"{n}. {title}: {done} of {total}" + (f" ({by_show_me} with Show me)" if by_show_me else "")
              for n, (title, (done, total, by_show_me)) in enumerate(chapters.items(), 1)]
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
    don't have it.

    Args:
        data (dict): The progress file.
        levels (list): The levels to score.

    Returns:
        int: How many levels had PASTED_MIN or more characters pasted, at least PASTED_SHARE of the answer.
    """
    count = 0
    for level, record in records(data, levels):
        pasted = record.get("pasted", 0) if isinstance(record.get("pasted"), (int, float)) else 0
        attempt = correct_answer(record)
        if attempt and pasted >= PASTED_MIN and pasted >= PASTED_SHARE * typed(level, attempt.get("answer", "")):
            count += 1
    return count


def loaded_from_others(data, levels, email):
    """Describe the levels that were loaded from a file belonging to someone else.

    When a progress file is loaded, the app marks each level it takes from the file with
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
    return [f"{n} {were(n)} loaded from a file "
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
LEVELS = OUTLINE["levels"]  # the weights below depend on how many levels there are


@required()
@weight(0)
def test_file():
    """Progress file"""
    data = load("pytrail.json")
    message = problem(data)
    assert not message, message
    student = data.get("student", {})
    test_file.output = (f"Progress for {student.get('name') or '(no name)'} ({student.get('email') or 'no email'}), "
                        f"downloaded {str(data.get('exported', '?'))[:10]}.")
    if data.get("version") != OUTLINE["version"]:
        test_file.output += ("\nThis file was made with an older version of the levels. Reload the app to get "
                             "any new levels, and download your progress file again before you next submit.")


@weight(len(LEVELS))
def test_achievement():
    """Achievement: levels finished"""
    score, text = achievement(load("pytrail.json"), LEVELS)
    test_achievement.score = score
    test_achievement.output = text


@weight(effort_points(LEVELS))
def test_effort():
    """Effort: levels worked on"""
    score, text = effort(load("pytrail.json"), LEVELS)
    test_effort.score = score
    test_effort.output = text


@weight(0)
def test_concerns():
    """File checks"""
    found = concerns(load("pytrail.json"), LEVELS, submitter_email())
    test_concerns.output = "\n".join(found) if found else "No problems found."
