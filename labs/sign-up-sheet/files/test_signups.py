"""Basic tests for signups.py. Add more of your own."""

from signups import capitalize_words, clean_file, parse_line, read_signups, write_signups


def test_capitalize_words():
    assert capitalize_words("ada lovelace") == "Ada Lovelace"


def test_capitalize_words_other_letters():
    assert capitalize_words("LeBron washington") == "LeBron Washington"


def test_capitalize_words_extra_spaces():
    assert capitalize_words("  grace   hopper ") == "Grace Hopper"


def test_parse_line():
    line = "LeBron washington, LEBRON@example.com, 1\n"
    assert parse_line(line) == ("LeBron Washington", "lebron@example.com", 1)


def test_parse_line_missing_field():
    assert parse_line("Alan Turing, alan@example.com\n") is None
    assert parse_line("\n") is None


def test_parse_line_no_name():
    assert parse_line("  , ada@example.com, 2\n") is None


def test_parse_line_bad_email():
    assert parse_line("mary jackson, mary at example.com, 1\n") is None


def test_parse_line_bad_guests():
    assert parse_line("katherine johnson, katherine@example.com, two\n") is None
    assert parse_line("edsger dijkstra, edsger@example.com, -1\n") is None


def test_read_signups():
    assert read_signups("signups.txt") == [
        ("Ada Lovelace", "ada@example.com", 2),
        ("Grace Hopper", "grace@example.com", 0),
        ("LeBron Washington", "lebron@example.com", 1),
        ("Annie Easley", "annie@example.com", 3),
        ("Radia Perlman", "radia@example.com", 1),
    ]


def test_read_signups_no_file():
    assert read_signups("no_such_file.txt") == []


def test_write_signups():
    write_signups("output.txt", [("Ada Lovelace", "ada@example.com", 2)])
    with open("output.txt") as file:
        assert file.read() == "Ada Lovelace,ada@example.com,2\n"


def test_write_signups_again():
    write_signups("output.txt", [("Ada Lovelace", "ada@example.com", 2)])
    signups = [("Grace Hopper", "grace@example.com", 0), ("Alan Turing", "alan@example.com", 1)]
    write_signups("output.txt", signups)
    with open("output.txt") as file:
        assert file.read() == "Grace Hopper,grace@example.com,0\nAlan Turing,alan@example.com,1\n"


def test_clean_file():
    assert clean_file("signups.txt", "output.txt") == 12
    with open("output.txt") as file:
        assert file.readline() == "Ada Lovelace,ada@example.com,2\n"
