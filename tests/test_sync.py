"""Check how progress from two places is merged, by running the app's sync.js in Node."""

import json
import os
import random
import subprocess
from datetime import datetime, timezone

import pytest

HERE = os.path.dirname(os.path.abspath(__file__))
START = 1793520000  # November 1, 2026, in seconds
RANK = {"solved": 2, "shown": 1, None: 0}


def iso(seconds):
    return datetime.fromtimestamp(START + seconds, timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def ms(seconds):
    return (START + seconds) * 1000


def record(**changes):
    return {"first_seen": iso(0), "finished": None, "result": None, "hint": False, "shown": False, "active_ms": 0, "tries": 0,
            "misses": 0, "attempts": [], "draft": None, "draftType": "write", "draft_at": 0, "pasted": 0, **changes}


def progress(**changes):
    return {"app": "pytrail", "format": 3, "install": "a1", "created": iso(0), "student": {"name": "", "email": ""},
            "student_at": 0, "current": None, "current_at": 0, "levels": {}, "days": [], "active_ms": 0, "loads": [],
            "emails": [], "asked": False, "erased": 0, **changes}


def merge(*pairs):
    """Merge pairs of progress.

    Args:
        pairs (tuple): Each has two dictionaries from progress(), and the total active time they shared or None.

    Returns:
        list: The merged progress for each pair.
    """
    result = subprocess.run(["node", os.path.join(HERE, "check_sync.js")], input=json.dumps(pairs),
                            capture_output=True, text=True)
    assert result.returncode == 0, result.stderr
    return json.loads(result.stdout)


def merge_both(mine, theirs):
    # The merged progress, after checking that the order doesn't matter
    one, other = merge([mine, theirs, None], [theirs, mine, None])
    assert one == other
    return one


def merge_level(mine, theirs):
    return merge_both(progress(levels={"x": mine}), progress(levels={"x": theirs}))["levels"]["x"]


def random_progress(rng):
    # Small ranges, so that ties are common
    def random_record():
        result = rng.choice([None, "shown", "solved"])
        made = record(first_seen=iso(rng.randrange(5)), result=result, finished=iso(rng.randrange(5, 9)) if result else None,
                      hint=rng.random() < 0.5, tries=rng.randrange(3), misses=rng.randrange(3), active_ms=rng.randrange(3) * 1000,
                      pasted=rng.randrange(2), draft=rng.choice([None, "", "a", "b"]), draft_at=rng.choice([0, ms(6), ms(8)]))
        if loads and rng.random() < 0.5:
            made["load"] = rng.randrange(len(loads))
        return made

    loads = [{"email": email, "install": email * 2, "at": iso(rng.randrange(9))} for email in rng.sample("pqr", rng.randrange(4))]
    return progress(
        created=iso(rng.randrange(3)), loads=loads, levels={i: random_record() for i in rng.sample("uvwxyz", rng.randrange(6))},
        student={"name": rng.choice(["", "Ada"]), "email": rng.choice(["", "a@b.edu", "c@d.edu"])}, student_at=rng.choice([0, ms(6), ms(8)]),
        current=rng.choice([None, "x", "y"]), current_at=rng.choice([0, ms(6), ms(8)]), active_ms=rng.randrange(5) * 1000,
        days=sorted(rng.sample(["2026-10-30", "2026-11-01", "2026-11-05"], rng.randrange(4))), asked=rng.random() < 0.5,
        emails=[{"email": rng.choice("pq"), "at": iso(t)} for t in sorted(rng.sample(range(9), rng.randrange(3)))],
        erased=rng.choice([0, 0, 0, ms(7)]))


def test_random_progress(node):
    rng = random.Random(21)
    pairs = [(random_progress(rng), random_progress(rng)) for _ in range(2000)]
    merged = merge(*[[a, b, None] for a, b in pairs])
    assert merged == merge(*[[b, a, None] for a, b in pairs]), "the order matters"
    assert merged == merge(*[[m, a, None] for m, (a, _) in zip(merged, pairs)]), "merging again changes something"
    assert merged == merge(*[[m, b, None] for m, (_, b) in zip(merged, pairs)]), "merging again changes something"
    for m, pair in zip(merged, pairs):
        for side in pair:
            for level, old in side["levels"].items():
                if side["erased"] == m["erased"]:   # nothing finished is lost, or gets worse
                    assert RANK[m["levels"][level]["result"]] >= RANK[old["result"]]
        for level, new in m["levels"].items():   # each level still says where it came from
            sources = [side["loads"][side["levels"][level]["load"]]["email"] if "load" in side["levels"][level] else None
                       for side in pair if level in side["levels"]]
            assert (m["loads"][new["load"]]["email"] if "load" in new else None) in sources


@pytest.mark.parametrize("best, other", [
    (record(result="solved", finished=iso(9)), record(result="shown", finished=iso(5), shown=True)),
    (record(result="shown", finished=iso(9), shown=True), record(tries=8)),
    (record(result="solved", finished=iso(5), hint=True), record(result="solved", finished=iso(9))),
    (record(tries=3, attempts=[{"t": 1, "answer": "a", "ok": False}]), record(tries=2, attempts=[{"t": 5, "answer": "b", "ok": False}])),
], ids=["solved over shown", "shown over unfinished", "the earlier finish", "more tries"])
def test_the_record_further_along_is_kept_whole(node, best, other):
    merged = merge_level(best, other)
    assert all(merged[key] == best[key] for key in ("result", "finished", "hint", "shown", "attempts"))


def test_an_unfinished_level_keeps_both_changes(node):
    # A hint used in one tab, and a paste in the other
    merged = merge_level(record(hint=True, active_ms=1000), record(pasted=30, active_ms=5000))
    assert (merged["hint"], merged["pasted"], merged["active_ms"]) == (True, 30, 5000)


def test_the_latest_answer_is_kept(node):
    finished = record(result="solved", finished=iso(5), draft="old", draft_at=ms(5))
    assert merge_level(finished, record(draft="new", draft_at=ms(6)))["draft"] == "new"
    cleared = merge_level(finished, record(draft=None, draft_at=ms(6)))
    assert (cleared["draft"], cleared["result"]) == (None, "solved")
    assert merge_level(record(draft="from before format 3"), record())["draft"] == "from before format 3"


def test_name_email_and_current_level_are_the_latest(node):
    old = progress(student={"name": "Ada", "email": "a@b.edu"}, student_at=ms(1), current="x", current_at=ms(9))
    new = progress(student={"name": "Ada L", "email": ""}, student_at=ms(2), current="y", current_at=ms(3))
    merged = merge_both(old, new)
    assert (merged["student"], merged["current"]) == ({"name": "Ada L", "email": ""}, "x")


def test_active_time(node):
    # 60 seconds were shared, and then one tab added 10 and the other 5
    mine, theirs = progress(active_ms=70000), progress(active_ms=65000)
    shared, unknown = merge([mine, theirs, 60000], [mine, theirs, None])
    assert (shared["active_ms"], unknown["active_ms"]) == (75000, 70000)


def test_erasing(node):
    erased = progress(erased=ms(100000), created=iso(100000), install="b2")
    full = progress(levels={"before": record(result="solved", finished=iso(50)), "after": record(result="solved", finished=iso(100001), load=1)},
                    loads=[{"email": "p", "install": "1", "at": iso(1)}, {"email": "q", "install": "2", "at": iso(2)}],
                    student={"name": "Ada", "email": "a@b.edu"}, student_at=ms(5), current="before", current_at=ms(50), asked=True,
                    days=["2026-10-30", "2026-11-09"], active_ms=90000, emails=[{"email": "a@b.edu", "at": iso(5)}])
    merged = merge_both(erased, full)
    assert list(merged["levels"]) == ["after"]
    assert merged["loads"][merged["levels"]["after"]["load"]]["email"] == "q"
    assert len(merged["loads"]) == 1
    assert merged["days"] == ["2026-11-09"]
    assert merged["emails"] == []
    assert merged["student"] == {"name": "", "email": ""}
    assert (merged["created"], merged["current"], merged["active_ms"], merged["asked"]) == (iso(100000), None, 0, False)
