from typing import List


def solve(calories: List[int], k: int, lower: int, upper: int) -> int:
    points = total = 0
    for i, c in enumerate(calories):
        total += c
        if i >= k:
            total -= calories[i - k]
        if i < k - 1:
            continue
        if total < lower:
            points -= 1
        elif total > upper:
            points += 1
    return points
