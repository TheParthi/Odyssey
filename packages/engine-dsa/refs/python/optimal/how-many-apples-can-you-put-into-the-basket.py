from typing import List


def solve(weight: List[int]) -> int:
    total = count = 0
    for x in sorted(weight):
        total += x
        if total > 5000:
            break
        count += 1
    return count
