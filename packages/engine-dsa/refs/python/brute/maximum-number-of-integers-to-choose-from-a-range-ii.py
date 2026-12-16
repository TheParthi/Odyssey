from typing import List


def solve(banned: List[int], n: int, maxSum: int) -> int:
    ban = set(banned)
    total = 0
    count = 0
    for x in range(1, n + 1):
        if x in ban:
            continue
        if total + x > maxSum:
            break
        total += x
        count += 1
    return count
