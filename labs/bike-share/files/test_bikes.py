"""Basic tests for bikes.py. Add more of your own."""

from bikes import busiest_day, count_by, load_rides, load_stations, make_report, summarize

RIDES = [
    {"day": "Fri", "start": "LIB", "end": "GYM", "minutes": 10},
    {"day": "Sat", "start": "GYM", "end": "LIB", "minutes": 15},
    {"day": "Sat", "start": "LIB", "end": "LIB", "minutes": 30},
    {"day": "Sun", "start": "LIB", "end": "GYM", "minutes": 12},
    {"day": "Sun", "start": "LIB", "end": "GYM", "minutes": 11},
]


def test_load_stations():
    stations = load_stations("stations.json")
    assert stations["LIB"] == "Library"
    assert list(stations) == ["LIB", "GYM", "MKT", "PRK", "BUS"]


def test_load_rides():
    rides = load_rides("rides.csv")
    assert len(rides) == 23
    assert rides[0] == {"day": "Mon", "start": "LIB", "end": "GYM", "minutes": 11}


def test_count_by_day():
    assert count_by(RIDES, "day") == {"Fri": 1, "Sat": 2, "Sun": 2}


def test_count_by_start():
    assert count_by(RIDES, "start") == {"LIB": 4, "GYM": 1}


def test_busiest_day():
    assert busiest_day(load_rides("rides.csv")) == "Sat"


def test_busiest_day_tied():
    assert busiest_day(RIDES) == "Sat"


def test_summarize():
    stations = {"LIB": "Library", "GYM": "Recreation Center", "PRK": "Hillside Park"}
    assert summarize(RIDES, stations) == [
        {"name": "Library", "rides": 4, "minutes": 63},
        {"name": "Recreation Center", "rides": 1, "minutes": 15},
        {"name": "Hillside Park", "rides": 0, "minutes": 0},
    ]


def test_make_report():
    lines = make_report("rides.csv", "stations.json").split("\n")
    assert lines == [
        "Busiest day: Sat",
        "Library: 9 rides, 147 minutes",
        "Recreation Center: 5 rides, 87 minutes",
        "Farmers Market: 4 rides, 44 minutes",
        "Hillside Park: 0 rides, 0 minutes",
        "Bus Station: 5 rides, 41 minutes",
    ]
