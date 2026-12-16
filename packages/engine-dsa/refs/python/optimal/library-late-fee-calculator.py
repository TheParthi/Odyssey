from typing import List


def solve(daysLate: List[int]) -> int:
    total = 0
    for d in daysLate:
        if d == 1:
            total += 1
        elif d <= 5:
            total += 2 * d
        else:
            total += 3 * d
    return total
