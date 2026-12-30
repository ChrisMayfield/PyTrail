"""Basic tests for subtitles.py. Add more of your own."""

from subtitles import SUBTITLES, remove_sounds, shift_line, shift_lines, sync_lines, to_seconds, to_time


def test_to_seconds():
    assert to_seconds("00:01:15") == 75
    assert to_seconds("02:00:09") == 7209


def test_to_time():
    assert to_time(75) == "00:01:15"
    assert to_time(7209) == "02:00:09"


def test_shift_line():
    assert shift_line("00:01:15 Where are we?", 10) == "00:01:25 Where are we?"


def test_shift_line_new_hour():
    assert shift_line("00:59:58 We made it home!", 5) == "01:00:03 We made it home!"


def test_shift_line_earlier():
    assert shift_line("00:01:02 Meet me at 10:30.", -5) == "00:00:57 Meet me at 10:30."


def test_shift_line_before_the_start():
    assert shift_line("00:00:04 [wind howls]", -10) == "00:00:00 [wind howls]"


def test_shift_lines():
    lines = ["00:00:09 Where are we?", "00:00:12 At the lake."]
    assert shift_lines(lines, 3) == ["00:00:12 Where are we?", "00:00:15 At the lake."]


def test_shift_lines_makes_a_new_list():
    lines = ["00:00:09 Where are we?", "00:00:12 At the lake."]
    shift_lines(lines, 3)
    assert lines == ["00:00:09 Where are we?", "00:00:12 At the lake."]


def test_remove_sounds():
    lines = ["00:00:21 [ice cracks]", "00:00:24 I think we found the lake."]
    assert remove_sounds(lines) == ["00:00:24 I think we found the lake."]


def test_remove_sounds_keeps_words():
    assert remove_sounds(["00:00:57 [whispers] Don't move."]) == ["00:00:57 [whispers] Don't move."]


def test_sync_lines():
    lines = sync_lines(SUBTITLES, "where are we", "00:00:14")
    assert lines[0] == "00:00:09 [wind howls]"
    assert lines[1] == "00:00:14 Where are we?"
    assert lines[-1] == "01:00:08 [door slams]"


def test_sync_lines_first_match():
    lines = sync_lines(SUBTITLES, "the lake", "00:00:10")
    assert lines[2] == "00:00:10 The map says we're at the lake."


def test_sync_lines_no_match():
    assert sync_lines(SUBTITLES, "penguin", "00:00:10") == SUBTITLES
