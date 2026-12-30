"""Pay for bus rides with different kinds of cards.

Author: YOUR NAME
"""

FARE = 200       # the regular price of one ride, in cents
DAY_PASS = 500   # the price of a day of rides, in cents


class Card:
    """A card that pays for rides."""

    def __init__(self, owner: str, balance: int) -> None:
        """Make a card that hasn't been used today.

        Args:
            owner: The name of the person who has the card.
            balance: The amount of money on the card, in cents.
        """

    def __str__(self) -> str:
        """Describe the card.

        Returns:
            The owner and the balance in dollars, such as "Ada: $7.50".
        """

    def add(self, amount: int) -> None:
        """Put more money on the card.

        Args:
            amount: The number of cents to add.

        Raises:
            ValueError: If the amount isn't greater than zero.
        """

    def fare(self) -> int:
        """Find the price of the next ride.

        Returns:
            The number of cents.
        """

    def ride(self) -> bool:
        """Pay for a ride, if the balance is high enough.

        Returns:
            Whether the card paid for the ride.
        """

    def new_day(self) -> None:
        """Start counting the rides from zero."""


class StudentCard(Card):
    """A card for a student, who pays half of the regular fare."""


class DayPass(Card):
    """A card that pays for a whole day with the first ride."""


class Bus:
    """A bus that people board with their cards."""
