"""Report on a week of a bike share program.

Author: PyTrail
"""

import csv
import json


def load_stations(filename: str) -> dict[str, str]:
    """Read the names of the stations from a JSON file.

    Args:
        filename: The name of the file.

    Returns:
        The name of each station, by id.
    """
    with open(filename) as file:
        data = json.load(file)
    return {station["id"]: station["name"] for station in data["stations"]}


def load_rides(filename: str) -> list[dict]:
    """Read the rides from a CSV file.

    Args:
        filename: The name of the file.

    Returns:
        One record for each ride, with the keys "day", "start", "end", and "minutes".
    """
    rides = []
    with open(filename) as file:
        rows = csv.reader(file)
        for day, start, end, minutes in rows:
            if minutes == "minutes":
                minutes = 0
            rides.append({"day": day, "start": start, "end": end, "minutes": int(minutes)})
    return rides


def count_by(rides: list[dict], key: str) -> dict[str, int]:
    """Count the rides that have each value of a key.

    Args:
        rides: The records of the rides.
        key: One of the keys in each record, such as "day".

    Returns:
        The number of rides for each value.
    """
    counts = {}
    for ride in rides:
        value = ride[key]
        counts[value] = counts.get(value, 0) + 1
    return counts


def busiest_day(rides: list[dict]) -> str:
    """Find the day with the most rides.

    Args:
        rides: The records of the rides, with at least one.

    Returns:
        The day, or the first one in the list if there is a tie.
    """
    counts = count_by(rides, "day")
    best = rides[0]["day"]
    for day in counts:
        if counts[day] > counts[best]:
            best = day
    return best


def summarize(rides: list[dict], stations: dict[str, str]) -> list[dict]:
    """Add up the rides that started at each station.

    Args:
        rides: The records of the rides.
        stations: The name of each station, by id.

    Returns:
        One record for each station, with the keys "name", "rides", and "minutes".
    """
    counts = count_by(rides, "start")
    summary = []
    for station, name in stations.items():
        minutes = sum([ride["minutes"] for ride in rides if ride["start"] == station])
        summary.append({"name": name, "rides": counts.get(station, 0), "minutes": minutes})
    return summary


def make_report(rides_file: str, stations_file: str) -> str:
    """Write a report about the busiest day and each station.

    Args:
        rides_file: The name of a CSV file.
        stations_file: The name of a JSON file.

    Returns:
        The lines of the report, with a newline between them.
    """
    rides = load_rides(rides_file)
    lines = [f"Busiest day: {busiest_day(rides)}"]
    for record in summarize(rides, load_stations(stations_file)):
        lines.append(f"{record['name']}: {record['rides']} rides, {record['minutes']} minutes")
    return "\n".join(lines)
