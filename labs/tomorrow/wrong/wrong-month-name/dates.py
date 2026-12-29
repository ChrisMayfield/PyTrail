"""Find out what day is tomorrow.

Author: PyTrail
"""

MONTHS = ("January", "February", "March", "April", "May", "June", "July",
          "August", "September", "October", "November", "December")


def is_leap(year):
    """Decide whether a year is a leap year.

    Args:
        year (int): The year.

    Returns:
        bool: True if the year is a leap year.
    """
    return (year % 4 == 0 and year % 100 != 0) or year % 400 == 0


def days_in_month(year, month):
    """Find the length of a month.

    Args:
        year (int): The year, since February has 29 days in a leap year.
        month (int): The month, from 1 to 12.

    Returns:
        int: The number of days.
    """
    if month == 2:
        if is_leap(year):
            return 29
        return 28
    if month == 4 or month == 6 or month == 9 or month == 11:
        return 30
    return 31


def next_day(date):
    """Find the date of the day after another date.

    Args:
        date (tuple): The year, month, and day.

    Returns:
        tuple: The year, month, and day of the next day.
    """
    year, month, day = date
    if day < days_in_month(year, month):
        return year, month, day + 1
    if month < 12:
        return year, month + 1, 1
    return year + 1, 1, 1


def tomorrow_message(date):
    """Say what the date will be tomorrow.

    Args:
        date (tuple): The year, month, and day of today.

    Returns:
        str: A sentence (Ex: "Tomorrow is May 1, 2027.").
    """
    year, month, day = next_day(date)
    return f"Tomorrow is {MONTHS[month % 12]} {day}, {year}."
