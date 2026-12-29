"""Answer questions about a list of daily steps.

Author: PyTrail
"""


def best_day(steps):
    """Find the day with the most steps.

    Args:
        steps (list): The number of steps on each day.

    Returns:
        int: The day's number, counting from 1.
    """
    return steps.index(max(steps)) + 1


def days_to_goal(steps, goal):
    """Count the days until the total number of steps reaches a goal.

    Args:
        steps (list): The number of steps on each day.
        goal (int): The total to reach.

    Returns:
        int: The number of days, or -1 if the total never reaches the goal.
    """
    total = 0
    for day, count in enumerate(steps, 1):
        total += count
        if total >= goal:
            return day
    return -1


def longest_streak(steps, goal):
    """Find the most days in a row that each reach a goal.

    Args:
        steps (list): The number of steps on each day.
        goal (int): The number of steps that a day needs.

    Returns:
        int: The number of days in the longest streak.
    """
    longest = 0
    streak = 0
    for count in steps:
        if count >= goal:
            streak += 1
            if streak > longest:
                longest = streak
        else:
            streak = 0
    return longest


def fill_missing(steps):
    """Replace each 0 in the list with the average of the other days.

    Args:
        steps (list): The number of steps on each day.
    """
    total = 0
    days = 0
    for count in steps:
        if count > 0:
            total += count
            days += 1
    if days > 0:
        for i in range(len(steps)):
            if steps[i] == 0:
                steps = steps[:i] + [total // days] + steps[i + 1:]
