# PyTrail: status and next steps

Built in October 2026, during Week 10 of Fall 2026. All 125 levels are written and tested, and the
app is published on the course website, with the "PyTrail Progress" assignment on Gradescope (see the
[README](README.md)). What remains:

1. **Pilot it:** have a TA or a few students play it from start to finish, time them, and fix any levels
   where they stall. An experienced student should finish in an hour or two.
2. **Floating-point round-off:** write a separate level on why `0.1 + 0.2` isn't exactly `0.3`, and
   why floats should be rounded or compared with a tolerance instead of `==`. It was cut from
   "Arithmetic operators" (Expressions), which had too many ideas. Skulpt shows `0.1 + 0.2` as `0.3`
   (see [Python in the browser](docs/internals.md#python-in-the-browser)), so make it a Predict or
   Choose level, whose answers come from real Python.
