"""Roll five dice, and score them.

Author: PyTrail
"""

import random


def roll_dice(count: int) -> list[int]:
    """Roll some dice.

    Args:
        count: The number of dice.

    Returns:
        Random integers from 1 to 6.
    """
    dice = []
    for _ in range(count):
        dice.append(random.randint(1, 6))
    return dice


def tally(dice: list[int]) -> dict[int, int]:
    """Count how many times each value was rolled.

    Args:
        dice: The dice, each from 1 to 6.

    Returns:
        The number of dice that have each value.
    """
    counts = {1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0}
    for die in dice:
        if die not in counts:
            counts[die] = 0
        counts[die] += 1
    return counts


def is_straight(dice: list[int]) -> bool:
    """Decide whether the dice are five numbers in a row, in any order.

    Args:
        dice: Five dice.

    Returns:
        True if the dice are a straight.
    """
    values = sorted(dice)
    return values == [1, 2, 3, 4, 5] or values == [2, 3, 4, 5, 6]


def score(dice: list[int]) -> int:
    """Find the number of points for a roll.

    Args:
        dice: Five dice.

    Returns:
        The points for the best pattern in the dice.
    """
    counts = tally(dice)
    most = 0
    for die in dice:
        if counts[die] > most:
            most = counts[die]
    if most == 5:
        return 50
    if is_straight(dice):
        return 40
    if most == 4:
        return 30
    if most == 3 and len(counts) == 2:
        return 25
    if most == 3:
        return 15
    return max(dice)


def play(goal: int) -> int:
    """Roll five dice until the total score reaches a goal, and print each roll.

    Args:
        goal: The total to reach.

    Returns:
        The number of rolls.
    """
    total = 0
    rolls = 0
    while total < goal:
        dice = roll_dice(5)
        points = score(dice)
        total += points
        rolls += 1
        print(f"{dice} scores {points}, for a total of {total}")
    return rolls
