from typing import List


def solve(flowers: List[int], k: int) -> int:
    n = len(flowers)
    days = [0] * (n + 1)
    for d in range(1, n + 1):
        days[flowers[d - 1]] = d
    best = float("inf")
    left, right, i = 1, k + 2, 2
    while right <= n:
        if i == right:
            best = min(best, max(days[left], days[right]))
            left = right
            right = left + k + 1
            i = left + 1
        elif days[i] < max(days[left], days[right]):
            left = i
            right = left + k + 1
            i = left + 1
        else:
            i += 1
    return -1 if best == float("inf") else best
