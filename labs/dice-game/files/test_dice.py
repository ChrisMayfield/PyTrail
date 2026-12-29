"""Basic tests for dice.py. Add more of your own."""

import random

from dice import is_straight, play, roll_dice, score, tally


def test_roll_dice():
    dice = roll_dice(5)
    assert len(dice) == 5
    for die in dice:
        assert 1 <= die <= 6


def test_roll_dice_seed():
    random.seed(1)
    assert roll_dice(5) == [2, 5, 1, 3, 1]
    assert roll_dice(5) == [4, 4, 4, 6, 4]


def test_tally():
    assert tally([3, 5, 3, 3, 1]) == {3: 3, 5: 1, 1: 1}


def test_is_straight():
    assert is_straight([4, 2, 5, 3, 1])
    assert is_straight([2, 3, 4, 5, 6])


def test_is_straight_missing_number():
    assert not is_straight([1, 2, 3, 4, 6])


def test_score_of_a_kind():
    assert score([4, 4, 4, 4, 4]) == 50
    assert score([4, 4, 2, 4, 4]) == 30
    assert score([4, 1, 4, 4, 6]) == 15


def test_score_straight():
    assert score([4, 2, 5, 3, 1]) == 40


def test_score_full_house():
    assert score([2, 6, 2, 6, 2]) == 25


def test_score_anything_else():
    assert score([4, 1, 4, 5, 1]) == 5


def test_play(capsys):
    random.seed(0)
    assert play(35) == 3
    lines = capsys.readouterr().out.splitlines()   # what the function printed
    assert lines[0] == "[4, 4, 1, 3, 5] scores 5, for a total of 5"
    assert lines[1] == "[4, 4, 3, 4, 3] scores 25, for a total of 30"
    assert lines[2] == "[5, 2, 5, 2, 3] scores 5, for a total of 35"


def test_play_no_goal():
    assert play(0) == 0
