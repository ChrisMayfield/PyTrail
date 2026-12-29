"""Basic tests for dates.py. Add more of your own."""

from dates import days_in_month, is_leap, next_day, tomorrow_message


def test_is_leap():
    assert is_leap(2028)
    assert not is_leap(2027)


def test_is_leap_century():
    assert not is_leap(2100)
    assert is_leap(2000)


def test_days_in_month():
    assert days_in_month(2027, 4) == 30
    assert days_in_month(2027, 7) == 31


def test_days_in_month_february():
    assert days_in_month(2027, 2) == 28


def test_days_in_month_leap_year():
    assert days_in_month(2028, 2) == 29


def test_next_day():
    assert next_day((2027, 3, 14)) == (2027, 3, 15)


def test_next_day_end_of_month():
    assert next_day((2027, 4, 30)) == (2027, 5, 1)


def test_next_day_end_of_year():
    assert next_day((2027, 12, 31)) == (2028, 1, 1)


def test_next_day_leap_year():
    assert next_day((2028, 2, 28)) == (2028, 2, 29)


def test_tomorrow_message():
    assert tomorrow_message((2027, 4, 30)) == "Tomorrow is May 1, 2027."


def test_tomorrow_message_december():
    assert tomorrow_message((2027, 12, 24)) == "Tomorrow is December 25, 2027."
