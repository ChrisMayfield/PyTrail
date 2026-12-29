"""Basic tests for cipher.py. Add more of your own."""

from cipher import decrypt, encrypt, find_key, shift_letter


def test_shift_letter():
    assert shift_letter("a", 3) == "d"
    assert shift_letter("K", 10) == "U"


def test_shift_letter_starts_over():
    assert shift_letter("y", 3) == "b"
    assert shift_letter("Z", 1) == "A"


def test_shift_letter_backward():
    assert shift_letter("b", -3) == "y"


def test_shift_letter_not_a_letter():
    assert shift_letter("!", 5) == "!"


def test_encrypt():
    assert encrypt("Hello, World!", 3) == "Khoor, Zruog!"


def test_decrypt():
    assert decrypt("Khoor, Zruog!", 3) == "Hello, World!"


def test_find_key():
    assert find_key("Wood wo kd dro yvn yku dboo.", "oak") == 10


def test_find_key_missing():
    assert find_key("Hello, World!", "snake") == -1
