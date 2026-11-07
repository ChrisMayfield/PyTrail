# PyTrail: status and next steps

Built during Week 10 of Fall 2026, and extended to cover the gaps found in the homework and quizzes (see
[the plan](docs/plan2.md)). All 150 levels, in 20 chapters, are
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

1. **`is None` versus `== None`,** with `get()` returning `None` (`dict-methods`) and functions that
   return nothing (`return-vs-print`).
2. **Default parameter values in your own functions.** Keyword arguments appear only for `print`. Used in
   `labs/99_review2/week13.py`, but not in the objectives.
3. **`ord()` and `chr()`,** which explain why `"Zoo" < "apple"` in `boolean-expressions`, and are behind
   classic problems such as ciphers.
4. **Copying a list with `nums[:]` or `list(nums)`.** `copy-list` forbids both, to practice the loop; a
   later slicing level could show them as the everyday way.
5. **`str | None` in type hints,** for a function that returns a value or `None`. No level or homework uses
   it yet; it would fit with `is None` (item 1), if that becomes a level.
6. **`zip()` for parallel lists.** Common in Python, but the course loops over the indexes
   (`parallel-lists`), so at most a mention.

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

1. **Drop `remove-vowels` (Strings).** Its lesson says it "puts together two earlier ideas", and it is
   `count-vowels` with `count += 1` changed to `result += ch`.
2. **Drop `first-repeat` (Sets) or `review-unique` (Review).** Both keep a set of the values already seen,
   as does `input-until-repeat`. `review-unique` contains the pattern of `first-repeat`, plus building a
   list.
3. **Merge `random-basics` into `roll-until-six` (While).** The lesson on the `random` module would move
   into `roll-until-six`. But that level uses only `randint`, so `choice`, `shuffle`, and `seed` would no
   longer be practiced.
4. **Merge `mixed-types` into `type-conversion` (Expressions).** They overlap, as both evaluate
   expressions like `"Age: " + 19` and `int("3")`. But `mixed-types` was added on purpose to fill a gap
   found in the homework and quizzes (see [docs/plan2.md](docs/plan2.md)), so the merged level
   would have to keep its "find each operand's type first" idea.

Not to cut: `split-fields` (Slicing) and `parse-fields` (Files) look alike, but `parse-fields` adds
reading a file, a week later in the course.
