"""Pay for bus rides with different kinds of cards.

Author: PyTrail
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
        self.owner = owner
        self.balance = balance
        self.rides = 0

    def __str__(self) -> str:
        """Describe the card.

        Returns:
            The owner and the balance in dollars, such as "Ada: $7.50".
        """
        return f"{self.owner}: ${self.balance / 100:.2f}"

    def add(self, amount: int) -> None:
        """Put more money on the card.

        Args:
            amount: The number of cents to add.

        Raises:
            ValueError: If the amount isn't greater than zero.
        """
        if amount <= 0:
            raise ValueError("the amount must be greater than zero")
        self.balance += amount

    def fare(self) -> int:
        """Find the price of the next ride.

        Returns:
            The number of cents.
        """
        return FARE

    def ride(self) -> bool:
        """Pay for a ride, if the balance is high enough.

        Returns:
            Whether the card paid for the ride.
        """
        price = self.fare()
        if self.balance < price:
            return False
        self.balance -= price
        self.rides += 1
        return True

    def new_day(self) -> None:
        """Start counting the rides from zero."""
        self.rides = 0


class StudentCard(Card):
    """A card for a student, who pays half of the regular fare."""

    def __init__(self, owner: str, balance: int, school: str) -> None:
        """Make a student's card that hasn't been used today.

        Args:
            owner: The name of the student.
            balance: The amount of money on the card, in cents.
            school: The name of the student's school.
        """
        super().__init__(owner, balance)
        self.school = school

    def __str__(self) -> str:
        """Describe the card.

        Returns:
            The owner, the balance in dollars, and the school.
        """
        return f"{super().__str__()} ({self.school})"

    def fare(self) -> int:
        """Find the price of the next ride.

        Returns:
            The number of cents.
        """
        return super().fare() // 2


class DayPass(Card):
    """A card that pays for a whole day with the first ride."""

    def fare(self) -> int:
        """Find the price of the next ride.

        Returns:
            The number of cents.
        """
        if self.rides == 0:
            return DAY_PASS
        return 0

    def ride(self) -> bool:
        """Pay for a ride, if the balance is high enough.

        Returns:
            Whether the card paid for the ride.
        """
        price = self.fare()
        if self.balance < price:
            return False
        self.balance -= price
        self.rides += 1
        return True


class Bus:
    """A bus that people board with their cards."""

    def __init__(self, route: str) -> None:
        """Make an empty bus.

        Args:
            route: The name of the bus's route.
        """
        self.route = route
        self.riders = []
        self.money = 0

    def board(self, card: Card) -> bool:
        """Let a person ride the bus, if their card can pay.

        Args:
            card: The person's card, which can be any kind.

        Returns:
            Whether the person boarded the bus.
        """
        price = card.fare()   # before the ride, which can change the next fare
        if not card.ride():
            return False
        self.riders.append(card.owner)
        self.money += price
        return True
