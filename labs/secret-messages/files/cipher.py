"""Encrypt and decrypt secret messages.

Author: YOUR NAME
"""


def shift_letter(ch: str, key: int) -> str:
    """Shift a letter through the alphabet, starting over at the end.

    Args:
        ch: One character.
        key: The number of places to shift the letter.

    Returns:
        The shifted letter, or the same character if it isn't a letter.
    """


def encrypt(message: str, key: int) -> str:
    """Shift every letter of a message.

    Args:
        message: The original message.
        key: The number of places to shift each letter.

    Returns:
        The encrypted message.
    """


def decrypt(message: str, key: int) -> str:
    """Undo the encryption of a message.

    Args:
        message: The encrypted message.
        key: The key that was used to encrypt it.

    Returns:
        The original message.
    """


def find_key(message: str, word: str) -> int:
    """Find the key to an encrypted message, given a word that is in the original.

    Args:
        message: The encrypted message.
        word: A word in the original message.

    Returns:
        The smallest key from 0 to 25 that works, or -1 if none of them do.
    """
