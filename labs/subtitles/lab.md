---
title: Subtitles
after: slices
difficulty: intermediate
card: Fix the subtitles of a movie that appear too early or too late.
---

You're watching a movie, and the subtitles don't match what people are saying.
Each line appears a few seconds too early, or a few seconds too late.
This often happens when the subtitles were made for a different version of the movie, such as one with a longer introduction.

The subtitles in this lab are a list of strings.
Each string has the time when the subtitle appears, a space, and then the text:

```text
00:00:09 Where are we?
00:00:12 The map says we're at the lake.
```

The time has two digits each for the hours, minutes, and seconds, with colons between them.
So the second subtitle appears 12 seconds after the movie starts.

In this lab, you will write functions that move the subtitles to the right times.
The file `subtitles.py` has a list named `SUBTITLES` to try, and the definition and docstring of each function.
The file `test_subtitles.py` has some tests.
Each part below explains one or two of those tests.
Click **Test** at any time to run the tests.
Finish one part, and get its tests to pass, before you start the next.

## Part 1: Convert the times

Adding 10 seconds to a time such as `00:59:58` changes the hours, the minutes, and the seconds.
The math is much easier if the whole time is a number of seconds.

`to_seconds(time)` takes a time, and returns the total number of seconds as an integer.

```python
assert to_seconds("00:01:15") == 75
```

One minute is 60 seconds, and 60 + 15 is 75.
An hour is 3600 seconds.

`to_time(seconds)` does the opposite, and returns the time as a string.

```python
assert to_time(7209) == "02:00:09"
```

Each of the three numbers always has two digits.
You can assume that the number of seconds isn't negative, and that every movie is less than 100 hours long.

## Part 2: Shift one subtitle

`shift_line(line, seconds)` returns the line with that many seconds added to its time.
The text stays exactly the same.

```python
assert shift_line("00:59:58 We made it home!", 5) == "01:00:03 We made it home!"
```

If the number of seconds is negative, the subtitle appears earlier.
But no subtitle can appear before the movie starts, so if the new time would be less than zero, use `00:00:00`.

```python
assert shift_line("00:00:04 [wind howls]", -10) == "00:00:00 [wind howls]"
```

## Part 3: Shift every subtitle

`shift_lines(lines, seconds)` returns a new list, with every subtitle shifted by the same number of seconds.
The original list doesn't change.

```python
lines = ["00:00:09 Where are we?", "00:00:12 At the lake."]
later = shift_lines(lines, 3)
assert later == ["00:00:12 Where are we?", "00:00:15 At the lake."]
```

## Part 4: Remove the sounds

Some subtitles describe a sound, for people who can't hear the movie.
Other people might want to see only the words.

`remove_sounds(lines)` returns a new list, without the subtitles that only describe a sound.
Those are the ones whose text starts with `[` and ends with `]`.
The other subtitles stay in the same order, and the original list doesn't change.

```python
lines = ["00:00:21 [ice cracks]", "00:00:24 I think we found the lake."]
assert remove_sounds(lines) == ["00:00:24 I think we found the lake."]
```

A subtitle such as `00:00:57 [whispers] Don't move.` stays in the list, because its text ends with words that somebody says.

## Part 5: Match the movie

You probably don't know how many seconds too early or too late the subtitles are.
But you can listen for some words, and write down the time when you hear them.

`sync_lines(lines, words, time)` finds the first subtitle whose text contains the words.
The function returns a new list, with every subtitle shifted by the same number of seconds, so that the one with the words appears at the given time.
Uppercase and lowercase letters don't matter when looking for the words.

```python
lines = sync_lines(SUBTITLES, "where are we", "00:00:14")
assert lines[1] == "00:00:14 Where are we?"
```

That subtitle was at `00:00:09`, so all of the subtitles in the new list appear 5 seconds later than before.

If none of the subtitles contain the words, return a new list with the same lines and times as before.

After the tests pass, click **Run**, and then use your functions in the shell.
Suppose that you hear "Then where is the water?" 10 seconds after the movie starts.
What are the other subtitles, at the right times, without the sounds?

## Write your own tests

The tests in `test_subtitles.py` are only the basics.
Add some tests of your own to the end of that file.
Here are some cases that the tests don't check yet:

- What is `to_time(0)`?
  What about `to_time(59)`, `to_time(60)`, and `to_time(3600)`?
- Does `to_time(to_seconds(time))` always give you the same time back?
- What if the number of seconds to add is 0?
- What if the list of subtitles is empty, or every subtitle is a sound?
- What if the words are part of the time, such as "00", but not in any text?
- Do `remove_sounds` and `sync_lines` leave the original list the same?
  If `sync_lines` doesn't find the words, what happens to the original list when you append to the result?
