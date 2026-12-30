"""Basic tests for sizes.py. Add more of your own."""

from sizes import find_files, largest_files, list_files, load_folder, make_outline, total_size

TRIP = {
    "beach.jpg": 70,
    "Map.png": 40,
}
FOLDER = {
    "notes.txt": 5,
    "photos": {"cat.jpg": 40, "trip": TRIP},
    "empty": {},
    "song.mp3": 90,
}


def test_total_size_only_files():
    assert total_size(TRIP) == 110


def test_total_size():
    assert total_size(FOLDER) == 245


def test_total_size_empty():
    assert total_size({}) == 0


def test_list_files_only_files():
    assert list_files(TRIP) == [("beach.jpg", 70), ("Map.png", 40)]


def test_list_files():
    assert list_files(FOLDER) == [
        ("notes.txt", 5),
        ("photos/cat.jpg", 40),
        ("photos/trip/beach.jpg", 70),
        ("photos/trip/Map.png", 40),
        ("song.mp3", 90),
    ]


def test_find_files():
    assert find_files(FOLDER, ".jpg") == ["photos/cat.jpg", "photos/trip/beach.jpg"]


def test_find_files_any_case():
    assert find_files(FOLDER, "map") == ["photos/trip/Map.png"]
    assert find_files(FOLDER, "CAT") == ["photos/cat.jpg"]


def test_find_files_not_folders():
    assert find_files(FOLDER, "trip") == []


def test_largest_files():
    assert largest_files(FOLDER, 2) == [("song.mp3", 90), ("photos/trip/beach.jpg", 70)]


def test_largest_files_tied():
    assert largest_files(FOLDER, 3)[2] == ("photos/cat.jpg", 40)


def test_make_outline():
    assert make_outline(FOLDER) == [
        "notes.txt (5)",
        "photos/ (150)",
        "  cat.jpg (40)",
        "  trip/ (110)",
        "    beach.jpg (70)",
        "    Map.png (40)",
        "empty/ (0)",
        "song.mp3 (90)",
    ]


def test_laptop():
    laptop = load_folder("laptop.json")
    assert total_size(laptop) == 79467
    assert largest_files(laptop, 1) == [("photos/birthday/candles.mov", 48500)]
