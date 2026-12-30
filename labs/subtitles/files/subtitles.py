"""Fix subtitles that appear too early or too late.

Author: YOUR NAME
"""

SUBTITLES = [
    "00:00:04 [wind howls]",
    "00:00:09 Where are we?",
    "00:00:12 The map says we're at the lake.",
    "00:00:16 Then where is the water?",
    "00:00:21 [ice cracks]",
    "00:00:24 I think we found the lake.",
    "00:00:57 [whispers] Don't move.",
    "00:59:58 We made it home!",
    "01:00:03 [door slams]",
]


def to_seconds(time: str) -> int:
    """Convert a time to a number of seconds.

    Args:
        time: The hours, minutes, and seconds, such as "00:01:15".

    Returns:
        The total number of seconds.
    """


def to_time(seconds: int) -> str:
    """Convert a number of seconds to a time.

    Args:
        seconds: The total number of seconds, which isn't negative.

    Returns:
        The hours, minutes, and seconds, such as "00:01:15".
    """


def shift_line(line: str, seconds: int) -> str:
    """Change the time of one subtitle.

    Args:
        line: A time, a space, and the text of the subtitle.
        seconds: The number of seconds to add to the time, which can be negative.

    Returns:
        The line with the new time, which is never before 00:00:00.
    """


def shift_lines(lines: list[str], seconds: int) -> list[str]:
    """Change the times of all the subtitles.

    Args:
        lines: The subtitles, which don't change.
        seconds: The number of seconds to add to each time, which can be negative.

    Returns:
        A new list of the lines with their new times.
    """


def remove_sounds(lines: list[str]) -> list[str]:
    """Leave out the subtitles that only describe a sound.

    Args:
        lines: The subtitles, which don't change.

    Returns:
        A new list of the other lines.
    """


def sync_lines(lines: list[str], words: str, time: str) -> list[str]:
    """Shift all the subtitles so that one of them appears at the right time.

    Args:
        lines: The subtitles, which don't change.
        words: Some words in the text of a subtitle, in uppercase or lowercase.
        time: When the first subtitle with those words should appear.

    Returns:
        A new list of the lines, with the same times as before if none of them has the words.
    """
