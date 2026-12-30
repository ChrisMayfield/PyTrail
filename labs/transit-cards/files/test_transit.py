"""Basic tests for transit.py. Add more of your own."""

from pytest import raises

from transit import Bus, Card, DayPass, StudentCard


def test_card():
    card = Card("Ada", 750)
    assert card.owner == "Ada"
    assert card.balance == 750
    assert card.rides == 0


def test_card_str():
    assert str(Card("Ada", 750)) == "Ada: $7.50"


def test_add():
    card = Card("Ada", 750)
    card.add(500)
    assert card.balance == 1250


def test_add_nothing():
    card = Card("Ada", 750)
    with raises(ValueError):
        card.add(0)


def test_ride():
    card = Card("Ada", 750)
    assert card.fare() == 200
    assert card.ride()
    assert card.balance == 550
    assert card.rides == 1


def test_ride_exact_balance():
    card = Card("Ada", 200)
    assert card.ride()
    assert card.balance == 0


def test_ride_low_balance():
    card = Card("Ada", 150)
    assert not card.ride()
    assert card.balance == 150
    assert card.rides == 0


def test_new_day():
    card = Card("Ada", 750)
    card.ride()
    card.new_day()
    assert card.rides == 0
    assert card.balance == 550


def test_student_card():
    card = StudentCard("Bo", 250, "Pine Hill High")
    assert card.school == "Pine Hill High"
    assert str(card) == "Bo: $2.50 (Pine Hill High)"


def test_student_card_ride():
    card = StudentCard("Bo", 250, "Pine Hill High")
    assert card.ride()
    assert card.ride()
    assert not card.ride()
    assert card.balance == 50


def test_day_pass():
    card = DayPass("Cy", 600)
    assert card.fare() == 500
    assert card.ride()
    assert card.fare() == 0
    assert card.ride()
    assert card.balance == 100


def test_day_pass_new_day():
    card = DayPass("Cy", 600)
    card.ride()
    card.new_day()
    assert not card.ride()
    assert card.balance == 100


def test_subclasses():
    assert isinstance(StudentCard("Bo", 250, "Pine Hill High"), Card)
    assert isinstance(DayPass("Cy", 600), Card)


def test_inherited_methods():
    assert StudentCard.ride is Card.ride
    assert DayPass.ride is Card.ride
    assert DayPass.__str__ is Card.__str__


def test_student_card_uses_super():
    with open("transit.py") as file:
        code = file.read()
    code = code.split("class StudentCard")[1].split("\nclass ")[0]   # only this class
    assert "super().__init__(" in code
    assert "super().__str__()" in code
    assert "super().fare()" in code


def test_bus():
    bus = Bus("Green Line")
    assert bus.route == "Green Line"
    assert bus.riders == []
    assert bus.money == 0


def test_board():
    bus = Bus("Green Line")
    assert bus.board(Card("Ada", 750))
    assert bus.board(StudentCard("Bo", 250, "Pine Hill High"))
    assert bus.board(DayPass("Cy", 600))
    assert bus.riders == ["Ada", "Bo", "Cy"]
    assert bus.money == 800


def test_board_low_balance():
    bus = Bus("Green Line")
    assert not bus.board(Card("Ada", 150))
    assert bus.riders == []
    assert bus.money == 0
