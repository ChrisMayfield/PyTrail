"""Check how progress and the IDE's files from two places are merged, by running the app's sync.js in Node."""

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


def run_merges(cases, *args):
    # Each case is a list of arguments, which check_sync.js describes
    result = subprocess.run(["node", os.path.join(HERE, "check_sync.js"), *args], input=json.dumps(cases),
                            capture_output=True, text=True)
    assert result.returncode == 0, result.stderr
    return json.loads(result.stdout)


def merge(*pairs):
    """Merge pairs of progress.

    Args:
        pairs (tuple): Each has two dictionaries from progress(), and the total active time they shared or None.

    Returns:
        list: The merged progress for each pair.
    """
    return run_merges(pairs)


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


# The IDE's files

LABS = [{"id": "trip", "files": {"trip.py": "# Write the program here.\n"}}]


def space(files, id="s1", name="My files", **lab):
    return {"id": id, "name": name, **lab, "files": files}


def copy_of(*spaces, trash=None):
    return {"spaces": list(spaces), "trash": trash or {}}


def merge_spaces(base, mine, theirs, **options):
    return run_merges([[base, mine, theirs, {"labs": LABS, **options}]], "spaces")[0]


def merge_files(base, mine, theirs, unsaved=(), **lab):
    """Merge one workspace, where each argument is a dictionary of files, and base may be None.

    Returns:
        tuple: The merged files, and the names of the copies that were made.
    """
    merged = merge_spaces(None if base is None else copy_of(space(base, **lab)), copy_of(space(mine, **lab)),
                          copy_of(space(theirs, **lab)), unsaved={"s1": list(unsaved)})
    return merged["spaces"][0]["files"], [copy["copy"] for copy in merged["copies"]]


OLD = {"a.py": "a", "b.py": "b"}


@pytest.mark.parametrize("base, mine, theirs, files", [
    (OLD, {**OLD, "a.py": "a2"}, OLD, {**OLD, "a.py": "a2"}),
    (OLD, OLD, {**OLD, "a.py": "a2"}, {**OLD, "a.py": "a2"}),
    (OLD, {**OLD, "a.py": "a2"}, {**OLD, "b.py": "b2"}, {"a.py": "a2", "b.py": "b2"}),
    (OLD, {**OLD, "c.py": "c"}, {**OLD, "d.py": "d"}, {**OLD, "c.py": "c", "d.py": "d"}),
    (OLD, {"a.py": "a"}, OLD, {"a.py": "a"}),
    (OLD, OLD, {"a.py": "a"}, {"a.py": "a"}),
    (OLD, {"a.py": "a"}, {**OLD, "b.py": "b2"}, {"a.py": "a", "b.py": "b2"}),
    (OLD, {**OLD, "b.py": "b2"}, {"a.py": "a"}, {"a.py": "a", "b.py": "b2"}),
    (OLD, {**OLD, "a.py": "same"}, {**OLD, "a.py": "same"}, {**OLD, "a.py": "same"}),
    (OLD, {"a.py": "a", "c.py": "b"}, {**OLD, "b.py": "b2"}, {"a.py": "a", "c.py": "b2"}),
    (OLD, {**OLD, "b.py": "b2"}, {"a.py": "a", "c.py": "b"}, {"a.py": "a", "c.py": "b2"}),
    (OLD, {"a.py": "a", "c.py": "changed"}, {**OLD, "b.py": "b2"}, {"a.py": "a", "b.py": "b2", "c.py": "changed"}),
    (OLD, {"a.py": "a", "c.py": "b"}, {"a.py": "a", "d.py": "b"}, {"a.py": "a", "c.py": "b", "d.py": "b"}),
    ({"a.py": "", "b.py": ""}, {"c.py": "", "d.py": ""}, {"a.py": "a2", "b.py": ""}, {"a.py": "a2", "c.py": "", "d.py": ""}),
    (None, {"a.py": "a"}, {"b.py": "b"}, OLD),
], ids=["edited here", "edited there", "different files edited", "new files", "deleted here", "deleted there", "deleted here, edited there",
        "edited here, deleted there", "the same edit", "renamed here, edited there", "edited here, renamed there",
        "renamed and edited", "two new names", "unclear renames", "no base"])
def test_files_without_conflicts(node, base, mine, theirs, files):
    assert merge_files(base, mine, theirs) == (files, [])


@pytest.mark.parametrize("base", [{"a.py": "a"}, None], ids=["changed in both", "no base"])
def test_a_conflict_keeps_both_versions(node, base):
    files, copies = merge_files(base, {"a.py": "mine"}, {"a.py": "theirs"})
    assert (files, copies) == ({"a.py": "mine", "a_copy.py": "theirs"}, ["a_copy.py"])


def test_a_copy_never_takes_a_name(node):
    files, copies = merge_files(None, {"a.py": "mine", "A_COPY.py": "x"}, {"a.py": "theirs", "a_copy2.py": "y"})
    assert copies == ["a_copy3.py"]
    assert files == {"a.py": "mine", "A_COPY.py": "x", "a_copy2.py": "y", "a_copy3.py": "theirs"}


def test_the_same_conflict_makes_one_copy(node):
    files = {"a.py": "mine", "a_copy.py": "theirs"}
    assert merge_files(None, files, {"a.py": "theirs"}) == (files, [])


@pytest.mark.parametrize("nothing", ["", " \n", LABS[0]["files"]["trip.py"]], ids=["empty", "blank", "starter code"])
def test_nothing_is_not_a_conflict(node, nothing):
    for mine, theirs in ((nothing, "work"), ("work", nothing)):
        assert merge_files(None, {"trip.py": mine}, {"trip.py": theirs}, lab="trip") == ({"trip.py": "work"}, [])


def test_unsaved_text_counts_as_a_change(node):
    old = {"a.py": "a"}
    assert merge_files(old, old, {"a.py": "theirs"}, unsaved=["a.py"]) == ({"a.py": "a", "a_copy.py": "theirs"}, ["a_copy.py"])
    assert merge_files(old, old, {}, unsaved=["a.py"]) == (old, [])
    assert merge_files(old, old, {"b.py": "a"}, unsaved=["a.py"]) == ({"a.py": "a", "b.py": "a"}, [])
    assert merge_files({"a.py": ""}, {"a.py": ""}, {"a.py": "theirs"}, unsaved=["a.py"])[0] == {"a.py": "", "a_copy.py": "theirs"}


def test_matching_workspaces(node):
    mine = copy_of(space({"a.py": "a"}, "m1"), space({"trip.py": "t"}, "m2", "Trip", lab="trip"), space({"c.py": "c"}, "m3", "Mine"))
    theirs = copy_of(space({"b.py": "b"}, "t1", "my FILES"), space({}, "t2", "Renamed", lab="trip"), space({"d.py": "d"}, "t3", "Theirs"))
    merged = merge_spaces(None, mine, theirs)
    assert merged["ids"] == {"m1": "t1", "m2": "t2"}
    assert [(s["id"], s["name"], sorted(s["files"])) for s in merged["spaces"]] == [
        ("t1", "my FILES", ["a.py", "b.py"]), ("t2", "Renamed", ["trip.py"]), ("t3", "Theirs", ["d.py"]), ("m3", "Mine", ["c.py"])]


def test_deleting_and_renaming_workspaces(node):
    one, two = space({"a.py": "a"}), space({"b.py": "b"}, "s2", "Two")
    base = copy_of(one, two)
    assert merge_spaces(base, copy_of(one), base)["spaces"] == [one]
    assert merge_spaces(base, base, copy_of(one))["spaces"] == [one]
    edited = space({"b.py": "b2"}, "s2", "Two")
    assert merge_spaces(base, copy_of(one), copy_of(one, edited))["spaces"] == [one, edited]
    assert merge_spaces(base, copy_of(one, edited), copy_of(one))["spaces"] == [one, edited]
    assert merge_spaces(base, base, copy_of(one), unsaved={"s2": ["b.py"]})["spaces"] == [one, two]
    assert len(merge_spaces(base, copy_of(one), copy_of(two))["spaces"]) == 1   # the IDE needs one
    renamed = space({"b.py": "b"}, "s2", "New")
    for mine, theirs in ((renamed, edited), (edited, renamed)):
        assert merge_spaces(base, copy_of(one, mine), copy_of(one, theirs))["spaces"][1] == space({"b.py": "b2"}, "s2", "New")


def test_workspace_names_stay_different(node):
    base = copy_of(space({}, "s1", "One"), space({}, "s2", "Two"))
    merged = merge_spaces(base, copy_of(space({}, "s1", "Same"), space({}, "s2", "Two")),
                          copy_of(space({}, "s1", "One"), space({}, "s2", "same")))
    assert [s["name"] for s in merged["spaces"]] == ["Same", "same copy"]


def test_trash(node):
    spaces = [space({"a.py": "a"})]
    base = copy_of(*spaces, trash={"1/x.py": "x", "2/y.py": "y"})
    mine = copy_of(*spaces, trash={"2/y.py": "y", "3/z.py": "z"})
    theirs = copy_of(*spaces, trash={"1/x.py": "x", "2/y.py": "y", "4/": space({"w.py": "w"})})
    assert sorted(merge_spaces(base, mine, theirs)["trash"]) == ["2/y.py", "3/z.py", "4/"]
    assert sorted(merge_spaces(None, mine, theirs)["trash"]) == ["1/x.py", "2/y.py", "3/z.py", "4/"]


def random_copy(rng, old=None):
    # Some files, or a few random changes to an old copy. Few names and texts, so that ties are common
    if old is None:
        ids = rng.sample(["s1", "s2", "s3"], rng.randrange(1, 4))
        return copy_of(*[space({n: rng.choice(["", "p", "q"]) for n in rng.sample("abc", rng.randrange(4))}, i, f"W{i}") for i in ids])
    new = json.loads(json.dumps(old))
    for _ in range(rng.randrange(5)):
        files, name = rng.choice(new["spaces"])["files"], rng.choice("abcd")
        action = rng.choice(["edit", "delete", "rename", "drop", "add"])
        if action == "edit":
            files[name] = f"{rng.choice('xyz')}"
        elif action == "delete":
            files.pop(name, None)
        elif action == "rename" and name in files:
            files[rng.choice("efg")] = files.pop(name)
        elif action == "drop" and len(new["spaces"]) > 1:
            new["spaces"].pop()
        elif action == "add" and len(new["spaces"]) < 5:
            number = rng.randrange(100, 104)
            if all(s["id"] != f"n{number}" for s in new["spaces"]):
                new["spaces"].append(space({name: "new"}, f"n{number}", rng.choice([f"W{number}", "Same"])))
    return new


def contents(merged):
    return {s["id"]: (s["name"], s["files"]) for s in merged["spaces"]}


def texts(copy):
    return {text for s in copy["spaces"] for text in s["files"].values() if text}


def test_random_files(node):
    rng = random.Random(22)
    cases = []
    for _ in range(3000):
        old = random_copy(rng)
        mine, theirs = random_copy(rng, old), random_copy(rng, old)
        cases.append([rng.choice([old, old, None]), mine, theirs, {}])
    results = run_merges(cases, "spaces")
    for (base, mine, theirs, _), merged in zip(cases, results):
        known = texts(base) if base else set()
        assert (texts(mine) | texts(theirs)) - known <= texts(merged), "new text was lost"
        names = [s["name"].lower() for s in merged["spaces"]]
        assert names and len(set(names)) == len(names)
        assert len({s["id"] for s in merged["spaces"]}) == len(names)
    # Syncing again changes nothing, and the other device, which uploaded theirs, gets exactly the same files
    merged = [{"spaces": m["spaces"], "trash": m["trash"]} for m in results]
    again = run_merges([[m, m, m, {}] for m in merged], "spaces")
    other = run_merges([[theirs, theirs, m, {}] for (_, _, theirs, _), m in zip(cases, merged)], "spaces")
    for m, one, two in zip(merged, again, other):
        assert contents(m) == contents(one) == contents(two)
        assert one["copies"] == two["copies"] == []
