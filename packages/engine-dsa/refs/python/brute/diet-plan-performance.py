from typing import List


def solve(calories: List[int], k: int, lower: int, upper: int) -> int:
    points = 0
    i = 0
    while i + k <= len(calories):
        total = sum(calories[i:i + k])
        if total < lower:
            points -= 1
        elif total > upper:
            points += 1
        i += 1
    return points
