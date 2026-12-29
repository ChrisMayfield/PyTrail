"""Basic tests for steps.py. Add more of your own."""

from steps import best_day, days_to_goal, fill_missing, longest_streak


def test_best_day():
    assert best_day([3000, 9000, 4000]) == 2


def test_best_day_first():
    assert best_day([9500, 9000, 4000]) == 1


def test_best_day_tied():
    assert best_day([3000, 8000, 5000, 8000]) == 2


def test_days_to_goal():
    assert days_to_goal([3000, 9000, 4000], 10000) == 2


def test_days_to_goal_exactly():
    assert days_to_goal([3000, 5000, 4000], 12000) == 3


def test_days_to_goal_never():
    assert days_to_goal([3000, 5000, 4000], 20000) == -1


def test_longest_streak():
    assert longest_streak([6000, 7000, 1000, 5000, 8000, 9000], 5000) == 3


def test_longest_streak_earlier():
    assert longest_streak([6000, 7000, 1000, 8000], 5000) == 2


def test_longest_streak_none():
    assert longest_streak([3000, 1000, 2000], 5000) == 0


def test_fill_missing():
    steps = [3000, 0, 4001]
    fill_missing(steps)
    assert steps == [3000, 3500, 4001]


def test_fill_missing_twice():
    steps = [0, 6000, 8000, 0]
    fill_missing(steps)
    assert steps == [7000, 6000, 8000, 7000]


def test_fill_missing_all():
    steps = [0, 0]
    fill_missing(steps)
    assert steps == [0, 0]
