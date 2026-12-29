"""Find out what day is tomorrow.

Author: YOUR NAME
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


def days_in_month(year, month):
    """Find the length of a month.

    Args:
        year (int): The year, since February has 29 days in a leap year.
        month (int): The month, from 1 to 12.

    Returns:
        int: The number of days.
    """


def next_day(date):
    """Find the date of the day after another date.

    Args:
        date (tuple): The year, month, and day.

    Returns:
        tuple: The year, month, and day of the next day.
    """


def tomorrow_message(date):
    """Say what the date will be tomorrow.

    Args:
        date (tuple): The year, month, and day of today.

    Returns:
        str: A sentence (Ex: "Tomorrow is May 1, 2027.").
    """
