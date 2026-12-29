"""Estimate the gas for a road trip.

Author: PyTrail
"""

import math

miles = float(input("Miles: "))
mpg = float(input("Miles per gallon: "))
price = float(input("Price per gallon: "))
tank = float(input("Gallons in a full tank: "))
people = int(input("People: "))

gallons = miles / mpg
cost = gallons * price
tanks = math.ceil(gallons / tank)
share = cost / people

print()
print(f"Gallons: {gallons:.1f}")
print(f"Cost: ${cost:.2f}")
print(f"Tanks: {tanks}")
print(f"Each person pays: ${share:.2f}")
