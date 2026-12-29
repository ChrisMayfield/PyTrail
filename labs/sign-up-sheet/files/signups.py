"""Clean up a messy sign-up sheet.

Author: YOUR NAME
"""


def capitalize_words(text: str) -> str:
    """Capitalize the first letter of each word.

    Args:
        text: Some words, which may have extra spaces around them.

    Returns:
        The same words, with one space between them.
    """


def parse_line(line: str) -> tuple | None:
    """Get the name, email address, and number of guests from a line.

    Args:
        line: One line of a messy file.

    Returns:
        The name, email address, and number of guests, or None if something is wrong.
    """


def read_signups(filename: str) -> list[tuple]:
    """Read the good lines of a messy file.

    Args:
        filename: The name of the messy file.

    Returns:
        One tuple for each email address, or an empty list if there is no file.
    """


def write_signups(filename: str, signups: list[tuple]) -> None:
    """Write a clean file.

    Args:
        filename: The name of the file to write.
        signups: The name, email address, and number of guests of each person.
    """


def clean_file(messy: str, clean: str) -> int:
    """Read a messy file, and write a clean one.

    Args:
        messy: The name of the file to read.
        clean: The name of the file to write.

    Returns:
        The number of people who are coming, including guests.
    """
