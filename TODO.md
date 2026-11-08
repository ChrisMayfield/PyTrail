# PyTrail: status and next steps

Built during Week 10 of Fall 2026, extended to cover the gaps found in the homework and quizzes (see
[plan2.md](docs/plan2.md)), and revised after testing every level on a phone (see
[plan3.md](docs/plan3.md)). All 150 levels, in 20 chapters, are
written and tested, and the app is published on the course website, with the "PyTrail Progress"
assignment on Gradescope (see the [README](README.md)). What remains:

1. **Pilot it:** have a TA or a few students play it from start to finish, time them, and fix any levels
   where they stall. An experienced student should finish in an hour or two.

## Topics to add

Building blocks of CS1 Python that no level covers yet, found by comparing the levels with the course's
homework and labs. PyTrail stays at 150 levels, so each new level needs a
[topic to cut](#topics-to-cut); the topics that fit as a question or item in an existing level have been
added that way.

**Worth considering:**

1. **Default parameter values in your own functions.** Keyword arguments appear only for `print`. Used in
   `labs/99_review2/week13.py`, but not in the objectives.
2. **Copying a list with `nums[:]` or `list(nums)`.** No level shows a copy, since `copy-list` (which
   practiced copying with a loop) was retired; `list-aliasing` shows why a copy matters, and a slicing
   level could show these as the everyday way.
3. **`zip()` for parallel lists.** Common in Python, but the course loops over the indexes
   (`parallel-lists`), so at most a mention.

Added in the phone review of Chapters 9–20 ([plan3.md](docs/plan3.md)): `is None` and `str | None`
(`is-none`), and `ord()` and `chr()` (`letter-codes`).

**Probably leave out** (not in the objectives, or not something the app can practice):

- Conditional expressions (`"even" if n % 2 == 0 else "odd"`).
- `raise` and `finally`.
- `lambda` and `*args`.
- `global`; `local-global` covers scope without it.
- The debugger and VS Code, which the app can't practice.
- Set operations such as union and intersection; the course uses only `set()`, `add`, `in`, and `len`.

## Topics to cut

Strongest first. Check that a level is still a near-duplicate before cutting it, since the levels may
have changed since this list was made. A level that is removed outright goes in
[docs/archive.md](docs/archive.md).

1. **Drop `first-repeat` (Sets) or `review-unique` (Review).** Both keep a set of the values already seen,
   as does `input-until-repeat`. `review-unique` contains the pattern of `first-repeat`, plus building a
   list.
2. **Merge `random-basics` into `roll-until-six` (While).** The lesson on the `random` module would move
   into `roll-until-six`. But that level uses only `randint`, so `choice`, `shuffle`, and `seed` would no
   longer be practiced.
3. **Merge `mixed-types` into `type-conversion` (Expressions).** They overlap, as both evaluate
   expressions like `"Age: " + 19` and `int("3")`. But `mixed-types` was added on purpose to fill a gap
   found in the homework and quizzes (see [docs/plan2.md](docs/plan2.md)), so the merged level
   would have to keep its "find each operand's type first" idea.

Not to cut: `split-fields` (Slicing) and `parse-fields` (Files) look alike, but `parse-fields` adds
reading a file, a week later in the course.
