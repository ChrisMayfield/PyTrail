"""Find out what is using the space on a computer.

Author: YOUR NAME
"""

import json


def load_folder(filename: str) -> dict:
    """Read a folder from a JSON file.

    This function is already finished.

    Args:
        filename: The name of the file.

    Returns:
        The size of each file and the contents of each folder, by name.
    """
    with open(filename) as file:
        return json.load(file)


def total_size(folder: dict) -> int:
    """Add up the sizes of all the files in a folder, at any depth.

    Args:
        folder: The size of each file and the contents of each folder, by name.

    Returns:
        The total size.
    """


def list_files(folder: dict) -> list[tuple[str, int]]:
    """List all the files in a folder, at any depth.

    Args:
        folder: The size of each file and the contents of each folder, by name.

    Returns:
        The path and the size of each file, in the same order as the folder.
    """


def find_files(folder: dict, text: str) -> list[str]:
    """Search for files by name, at any depth.

    Args:
        folder: The size of each file and the contents of each folder, by name.
        text: Part of a file's name, in uppercase or lowercase.

    Returns:
        The path of each file whose name contains the text, in the same order as the folder.
    """


def largest_files(folder: dict, count: int) -> list[tuple[str, int]]:
    """Find the files that use the most space, at any depth.

    Args:
        folder: The size of each file and the contents of each folder, by name.
        count: The number of files to find.

    Returns:
        The path and the size of each file, from largest to smallest.
    """


def make_outline(folder: dict) -> list[str]:
    """Describe a folder, with the contents of each inner folder indented below its name.

    Args:
        folder: The size of each file and the contents of each folder, by name.

    Returns:
        One line for each file and folder, in the same order as the folder.
    """
