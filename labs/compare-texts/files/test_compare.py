"""Basic tests for compare.py. Add more of your own."""

from compare import compare_files, count_words, most_common, read_words, shared_words, similarity

FIRST = {"fox": 2, "red": 2, "ran": 1}
SECOND = {"red": 1, "hen": 3, "ran": 5, "fast": 1}


def test_read_words():
    words = read_words("grapes.txt")
    assert words[:5] == ["one", "hot", "day", "a", "hungry"]
    assert len(words) == 58


def test_read_words_only_letters():
    words = read_words("crow.txt")
    assert "dont" in words
    assert "crow" in words


def test_read_words_no_empty_words():
    assert "" not in read_words("grapes.txt")


def test_count_words():
    assert count_words(["the", "fox", "saw", "a", "red", "fox"]) == {"fox": 2, "saw": 1, "red": 1}


def test_most_common():
    assert most_common(SECOND) == ["ran"]


def test_most_common_tied():
    assert most_common({"red": 2, "fox": 2, "ran": 1}) == ["fox", "red"]


def test_most_common_no_words():
    assert most_common({}) == []


def test_shared_words():
    assert shared_words(FIRST, SECOND) == ["ran", "red"]


def test_similarity():
    assert similarity(FIRST, SECOND) == 0.4


def test_similarity_same_words():
    assert similarity(FIRST, {"red": 1, "fox": 1, "ran": 1}) == 1.0


def test_similarity_no_words():
    assert similarity({}, {}) == 0.0


def test_compare_files():
    # Unlike splitlines(), split("\n") shows whether there is an extra newline at the end
    lines = compare_files("grapes.txt", "crow.txt").split("\n")
    assert lines == [
        "Most common in grapes.txt: fox",
        "Most common in crow.txt: cheese, fox",
        "In both: away, fox, hungry, said, saw, walked",
        "Alike: 15%",
    ]


def test_compare_files_nothing_shared():
    with open("output.txt", "w") as file:
        file.write("Penguins swim. Penguins waddle!\n")
    lines = compare_files("output.txt", "crow.txt").split("\n")
    assert lines[0] == "Most common in output.txt: penguins"
    assert lines[2:] == ["In both: none", "Alike: 0%"]
