"""Compare the words in two texts.

Author: PyTrail
"""

SMALL_WORDS = {
    "a", "an", "and", "are", "as", "at", "but", "her", "in", "is", "it", "of", "on", "or",
    "some", "the", "those", "to", "too", "was", "were", "what", "who", "with", "you", "your",
}


def read_words(filename: str) -> list[str]:
    """Read all the words in a file.

    Args:
        filename: The name of the file.

    Returns:
        The words in order, in lowercase, with only their letters.
    """
    words = []
    with open(filename) as file:
        for piece in file.read().split():
            word = "".join([ch for ch in piece.lower() if ch.isalpha()])
            if word != "":
                words.append(word)
    return words


def count_words(words: list[str]) -> dict[str, int]:
    """Count how many times each word appears, except for the small words.

    Args:
        words: Some words in lowercase.

    Returns:
        The number of times for each word that isn't in SMALL_WORDS.
    """
    counts = {}
    for word in words:
        if word not in SMALL_WORDS:
            counts[word] = counts.get(word, 0) + 1
    return counts


def most_common(counts: dict[str, int]) -> list[str]:
    """Find the word that appears the most times, or all of them if there is a tie.

    Args:
        counts: The number of times that each word appears.

    Returns:
        The words in alphabetical order, or an empty list if there are no words.
    """
    if len(counts) == 0:
        return []
    most = max(counts.values())
    return sorted([word for word, count in counts.items() if count == most])


def shared_words(first: dict[str, int], second: dict[str, int]) -> list[str]:
    """Find the words that are in both texts.

    Args:
        first: The number of times that each word appears in one text.
        second: The number of times that each word appears in the other text.

    Returns:
        The words in alphabetical order.
    """
    return sorted(set(first) & set(second))


def similarity(first: dict[str, int], second: dict[str, int]) -> float:
    """Measure how alike two texts are.

    Args:
        first: The number of times that each word appears in one text.
        second: The number of times that each word appears in the other text.

    Returns:
        The number of shared words divided by the number of different words in the two texts
        together, or 0.0 if there are no words.
    """
    together = set(first) | set(second)
    if len(together) == 0:
        return 0.0
    return sum([first[word] for word in shared_words(first, second)]) / sum(first.values())


def compare_files(first_file: str, second_file: str) -> str:
    """Write a report that compares two files.

    Args:
        first_file: The name of one file.
        second_file: The name of the other file.

    Returns:
        The four lines of the report, with a newline between them.
    """
    first = count_words(read_words(first_file))
    second = count_words(read_words(second_file))
    lines = [
        f"Most common in {first_file}: {list_words(most_common(first))}",
        f"Most common in {second_file}: {list_words(most_common(second))}",
        f"In both: {list_words(shared_words(first, second))}",
        f"Alike: {round(similarity(first, second) * 100)}%",
    ]
    return "\n".join(lines)


def list_words(words: list[str]) -> str:
    """Put some words on one line.

    Args:
        words: The words to list.

    Returns:
        The words with commas between them, or "none" if there aren't any.
    """
    return ", ".join(words) if len(words) > 0 else "none"
