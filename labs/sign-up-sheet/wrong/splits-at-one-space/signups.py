"""Clean up a messy sign-up sheet.

Author: PyTrail
"""


def capitalize_words(text: str) -> str:
    """Capitalize the first letter of each word.

    Args:
        text: Some words, which may have extra spaces around them.

    Returns:
        The same words, with one space between them.
    """
    words = []
    for word in text.strip().split(" "):
        words.append(word[0].upper() + word[1:])
    return " ".join(words)


def parse_line(line: str) -> tuple | None:
    """Get the name, email address, and number of guests from a line.

    Args:
        line: One line of a messy file.

    Returns:
        The name, email address, and number of guests, or None if something is wrong.
    """
    fields = line.split(",")
    if len(fields) != 3:
        return None
    name = capitalize_words(fields[0])
    email = fields[1].strip().lower()
    try:
        guests = int(fields[2])
    except ValueError:
        return None
    if name == "" or "@" not in email or guests < 0:
        return None
    return name, email, guests


def read_signups(filename: str) -> list[tuple]:
    """Read the good lines of a messy file.

    Args:
        filename: The name of the messy file.

    Returns:
        One tuple for each email address, or an empty list if there is no file.
    """
    signups = []
    seen = set()
    try:
        with open(filename) as file:
            for line in file:
                signup = parse_line(line)
                if signup is not None and signup[1] not in seen:
                    signups.append(signup)
                    seen.add(signup[1])
    except FileNotFoundError:
        pass
    return signups


def write_signups(filename: str, signups: list[tuple]) -> None:
    """Write a clean file.

    Args:
        filename: The name of the file to write.
        signups: The name, email address, and number of guests of each person.
    """
    with open(filename, "w") as file:
        for name, email, guests in signups:
            file.write(f"{name},{email},{guests}\n")


def clean_file(messy: str, clean: str) -> int:
    """Read a messy file, and write a clean one.

    Args:
        messy: The name of the file to read.
        clean: The name of the file to write.

    Returns:
        The number of people who are coming, including guests.
    """
    signups = read_signups(messy)
    write_signups(clean, signups)
    people = 0
    for signup in signups:
        people += 1 + signup[2]
    return people
