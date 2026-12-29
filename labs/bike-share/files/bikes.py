"""Report on a week of a bike share program.

Author: YOUR NAME
"""


def load_stations(filename: str) -> dict[str, str]:
    """Read the names of the stations from a JSON file.

    Args:
        filename: The name of the file.

    Returns:
        The name of each station, by id.
    """


def load_rides(filename: str) -> list[dict]:
    """Read the rides from a CSV file.

    Args:
        filename: The name of the file.

    Returns:
        One record for each ride, with the keys "day", "start", "end", and "minutes".
    """


def count_by(rides: list[dict], key: str) -> dict[str, int]:
    """Count the rides that have each value of a key.

    Args:
        rides: The records of the rides.
        key: One of the keys in each record, such as "day".

    Returns:
        The number of rides for each value.
    """


def busiest_day(rides: list[dict]) -> str:
    """Find the day with the most rides.

    Args:
        rides: The records of the rides, with at least one.

    Returns:
        The day, or the first one in the list if there is a tie.
    """


def summarize(rides: list[dict], stations: dict[str, str]) -> list[dict]:
    """Add up the rides that started at each station.

    Args:
        rides: The records of the rides.
        stations: The name of each station, by id.

    Returns:
        One record for each station, with the keys "name", "rides", and "minutes".
    """


def make_report(rides_file: str, stations_file: str) -> str:
    """Write a report about the busiest day and each station.

    Args:
        rides_file: The name of a CSV file.
        stations_file: The name of a JSON file.

    Returns:
        The lines of the report, with a newline between them.
    """
