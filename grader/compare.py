"""Compare the progress files of a whole class, for instructors.

The autograder sees one submission at a time, so it can't notice two students with
the same work. Download the submissions from Gradescope, unzip them, and run:

    python compare.py path/to/folder

It lists what appears under more than one student: an email, a Google account, a browser,
or levels finished at the same times. These are reasons to look closer, not proof. Nothing is
changed or sent anywhere, and only Python is needed. See ../docs/grading.md.
"""

import argparse
import json
import re
import sys
from collections import defaultdict
from itertools import combinations
from pathlib import Path

SAME_TIMES = 5  # finishing this many levels at exactly the same second is unusual
# What to read from Gradescope's metadata: the name of each submission's folder, and an email
FOLDER_LINE = re.compile(r"['\"]?([^\s:'\"]+)['\"]?:\s*$")
EMAIL_LINE = re.compile(r"[\s-]+:?email:\s*['\"]?([^\s'\"]+@[^\s'\"]+)")


def clean(value):
    """Put an email address or an id in the form used for comparing.

    Args:
        value (object): The text, or something missing.

    Returns:
        str: The text, trimmed and in lowercase.
    """
    return value.strip().lower() if isinstance(value, str) else ""


def dicts(value):
    """Keep the dictionaries in a list, since a file may have been edited.

    Args:
        value (object): What should be a list of dictionaries.

    Returns:
        list: The items that are dictionaries; empty if the value isn't a list.
    """
    return [item for item in value if isinstance(item, dict)] if isinstance(value, list) else []


def read_submitters(folder):
    """Read who submitted each file, from the metadata that Gradescope includes.

    Only the few lines needed are read, so that no YAML package has to be installed.

    Args:
        folder (Path): The folder of submissions.

    Returns:
        dict: The first submitter's email, for the path of each submission's folder.
    """
    found = {}
    for path in folder.rglob("submission_metadata.yml"):
        current = None
        for line in path.read_text(encoding="utf-8", errors="replace").splitlines():
            if top := FOLDER_LINE.match(line):
                current = path.parent / top[1]
            elif current and (email := EMAIL_LINE.match(line)):
                found.setdefault(current, clean(email[1]))
    return found


def is_progress(data):
    """Check that the data is a PyTrail progress file.

    Args:
        data (object): The parsed JSON.

    Returns:
        bool: Whether it is one.
    """
    return (isinstance(data, dict) and data.get("app") == "pytrail"
            and isinstance(data.get("levels"), dict))


def read_files(folder):
    """Read every progress file in a folder, and the folders inside it.

    Args:
        folder (Path): The folder of submissions.

    Returns:
        tuple: A dict of each student's progress files, and a list of the files that
        couldn't be read. A student is named by the Gradescope email, or without the
        metadata, by the file's folder.
    """
    submitters = read_submitters(folder)
    students, unread = defaultdict(list), []
    for path in sorted(folder.rglob("*.json")):
        name = str(path.relative_to(folder))
        try:
            data = json.loads(path.read_text(encoding="utf-8-sig"))
        except (OSError, ValueError, RecursionError):
            data = None
        if not is_progress(data):
            unread.append(name)
            continue
        email = next((submitters[parent] for parent in path.parents if parent in submitters), "")
        # Files next to each other, with no folders of their own, are different students
        place = name if path.parent == folder else str(path.parent.relative_to(folder))
        students[email or place].append({**data, "submitter": email})
    return dict(students), unread


def emails_in(data):
    """Find the emails of a progress file: now, earlier, of any files uploaded, and on Gradescope.

    Args:
        data (dict): The progress file.

    Returns:
        set: The emails.
    """
    found = {clean(item.get("email")) for item in dicts([data.get("student")])
             + dicts(data.get("emails")) + dicts(data.get("loads"))}
    return (found | {clean(data.get("submitter"))}) - {""}


def accounts_in(data):
    """Find the Google account that was signed in when a progress file was downloaded.

    Args:
        data (dict): The progress file.

    Returns:
        set: The account's email, if there is one.
    """
    return {clean(item.get("google")) for item in dicts([data.get("student")])} - {""}


def browsers_in(data):
    """Find the browsers that a progress file, and any files uploaded, came from.

    Args:
        data (dict): The progress file.

    Returns:
        set: The random ids that the app gave them.
    """
    return {clean(item.get("install")) for item in [data, *dicts(data.get("loads"))]} - {""}


def times_in(data):
    """Find when each level was finished.

    Args:
        data (dict): The progress file.

    Returns:
        set: A (level id, time) pair for each finished level.
    """
    times = {(level, record.get("finished")) for level, record in data["levels"].items()
             if isinstance(record, dict) and isinstance(record.get("finished"), str)}
    return {(level, time) for level, time in times if time}


def shared(students, find):
    """Find what more than one student has.

    Args:
        students (dict): Each student's progress files.
        find (Callable): Returns the set of things to compare in one file.

    Returns:
        dict: The students, as a sorted list, for each thing that two or more have.
    """
    owners = defaultdict(set)
    for student, files in students.items():
        for data in files:
            for item in find(data):
                owners[item].add(student)
    return {item: sorted(names) for item, names in sorted(owners.items()) if len(names) > 1}


def compare(students):
    """List what appears under more than one student.

    Args:
        students (dict): Each student's progress files, from read_files().

    Returns:
        list: One sentence for each thing found.
    """
    found = [f"Same email, {email}: {', '.join(names)}"
             for email, names in shared(students, emails_in).items()]
    found += [f"Same Google account, {email}: {', '.join(names)}"
              for email, names in shared(students, accounts_in).items()]
    found += [f"Same browser, {browser}: {', '.join(names)}"
              for browser, names in shared(students, browsers_in).items()]
    counts = defaultdict(int)
    for names in shared(students, times_in).values():
        for pair in combinations(names, 2):
            counts[pair] += 1
    found += [f"{count} levels finished at the same times: {', '.join(pair)}"
              for pair, count in sorted(counts.items(), key=lambda item: (-item[1], item[0]))
              if count >= SAME_TIMES]
    return found


def main():
    """Compare the files in the folder given on the command line."""
    parser = argparse.ArgumentParser(
        description="List what appears in more than one student's PyTrail progress file.")
    parser.add_argument(
        "folder", type=Path, help="the submissions, downloaded from Gradescope and unzipped")
    folder = parser.parse_args().folder
    if not folder.is_dir():
        sys.exit(f"There is no folder named {folder}. If it's a zip file, unzip it first.")
    students, unread = read_files(folder)
    noun = "student" if len(students) == 1 else "students"
    print(f"Compared the progress files of {len(students)} {noun}.")
    for name in unread:
        print(f"Not a progress file: {name}")
    print()
    print("\n".join(compare(students)) or "Nothing appears under more than one student.")


if __name__ == "__main__":
    main()
