"""Encrypt and decrypt secret messages.

Author: PyTrail
"""


def shift_letter(ch: str, key: int) -> str:
    """Shift a letter through the alphabet, starting over at the end.

    Args:
        ch: One character.
        key: The number of places to shift the letter.

    Returns:
        The shifted letter, or the same character if it isn't a letter.
    """
    if not ch.isalpha():
        return ch
    first = "a"
    if "A" <= ch <= "Z":
        first = "A"
    position = (ord(ch) - ord(first) + key) % 26
    return chr(ord(first) + position)


def encrypt(message: str, key: int) -> str:
    """Shift every letter of a message.

    Args:
        message: The original message.
        key: The number of places to shift each letter.

    Returns:
        The encrypted message.
    """
    result = ""
    for ch in message:
        result += shift_letter(ch, key)
    return result


def decrypt(message: str, key: int) -> str:
    """Undo the encryption of a message.

    Args:
        message: The encrypted message.
        key: The key that was used to encrypt it.

    Returns:
        The original message.
    """
    return encrypt(message, -key)


def find_key(message: str, word: str) -> int:
    """Find the key to an encrypted message, given a word that is in the original.

    Args:
        message: The encrypted message.
        word: A word in the original message.

    Returns:
        The smallest key from 0 to 25 that works, or -1 if none of them do.
    """
    for key in range(26):
        if word in decrypt(message, key):
            return key
        return -1
