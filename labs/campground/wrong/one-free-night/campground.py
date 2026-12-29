"""Calculate the bill for a campground reservation.

Author: PyTrail
"""

site = input("Site (tent, camper, or cabin): ")
nights = int(input("Nights: "))
weekend = int(input("Weekend nights: "))
people = int(input("People: "))
print()

if site == "tent":
    price = 20
elif site == "camper":
    price = 35
elif site == "cabin":
    price = 60
else:
    price = 0

if price > 0 and nights >= 1 and 0 <= weekend <= nights and 1 <= people <= 8:
    site_cost = price * nights
    weekend_cost = 10 * weekend
    if people > 4:
        extra_cost = 5 * (people - 4) * nights
    else:
        extra_cost = 0
    discount = price * (nights >= 7)
    total = site_cost + weekend_cost + extra_cost - discount

    print(f"Site: ${site_cost}")
    print(f"Weekend: ${weekend_cost}")
    print(f"Extra people: ${extra_cost}")
    print(f"Weekly discount: ${discount}")
    print(f"Total: ${total}")
else:
    print("Sorry, that reservation isn't possible.")
