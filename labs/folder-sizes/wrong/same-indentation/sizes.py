"""Find out what is using the space on a computer.

Author: PyTrail
"""

import json


def total_size(folder: dict) -> int:
    """Add up the sizes of all the files in a folder, at any depth.

    Args:
        folder: The size of each file and the contents of each folder, by name.

    Returns:
        The total size.
    """
    total = 0
    for item in folder.values():
        if isinstance(item, dict):
            total += total_size(item)
        else:
            total += item
    return total


def list_files(folder: dict) -> list[tuple[str, int]]:
    """List all the files in a folder, at any depth.

    Args:
        folder: The size of each file and the contents of each folder, by name.

    Returns:
        The path and the size of each file, in the same order as the folder.
    """
    files = []
    for name, item in folder.items():
        if isinstance(item, dict):
            for path, size in list_files(item):
                files.append((name + "/" + path, size))
        else:
            files.append((name, item))
    return files


def find_files(folder: dict, text: str) -> list[str]:
    """Search for files by name, at any depth.

    Args:
        folder: The size of each file and the contents of each folder, by name.
        text: Part of a file's name, in uppercase or lowercase.

    Returns:
        The path of each file whose name contains the text, in the same order as the folder.
    """
    found = []
    for path, _ in list_files(folder):
        name = path.split("/")[-1]
        if text.lower() in name.lower():
            found.append(path)
    return found


def largest_files(folder: dict, count: int) -> list[tuple[str, int]]:
    """Find the files that use the most space, at any depth.

    Args:
        folder: The size of each file and the contents of each folder, by name.
        count: The number of files to find.

    Returns:
        The path and the size of each file, from largest to smallest.
    """
    files = list_files(folder)
    files.sort(key=lambda pair: pair[1], reverse=True)
    return files[:count]


def make_outline(folder: dict) -> list[str]:
    """Describe a folder, with the contents of each inner folder indented below its name.

    Args:
        folder: The size of each file and the contents of each folder, by name.

    Returns:
        One line for each file and folder, in the same order as the folder.
    """
    lines = []
    for name, item in folder.items():
        if isinstance(item, dict):
            lines.append(f"{name}/ ({total_size(item)})")
            for line in make_outline(item):
                lines.append("  " + line.strip())
        else:
            lines.append(f"{name} ({item})")
    return lines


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


if __name__ == "__main__":
    laptop = load_folder("laptop.json")
    print("\n".join(make_outline(laptop)))
