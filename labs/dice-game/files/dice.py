"""Roll five dice, and score them.

Author: YOUR NAME
"""


def roll_dice(count: int) -> list[int]:
    """Roll some dice.

    Args:
        count: The number of dice.

    Returns:
        Random integers from 1 to 6.
    """


def tally(dice: list[int]) -> dict[int, int]:
    """Count how many times each value was rolled.

    Args:
        dice: The dice, each from 1 to 6.

    Returns:
        The number of dice that have each value.
    """


def is_straight(dice: list[int]) -> bool:
    """Decide whether the dice are five numbers in a row, in any order.

    Args:
        dice: Five dice.

    Returns:
        True if the dice are a straight.
    """


def score(dice: list[int]) -> int:
    """Find the number of points for a roll.

    Args:
        dice: Five dice.

    Returns:
        The points for the best pattern in the dice.
    """


def play(goal: int) -> int:
    """Roll five dice until the total score reaches a goal, and print each roll.

    Args:
        goal: The total to reach.

    Returns:
        The number of rolls.
    """
