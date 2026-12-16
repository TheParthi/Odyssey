from typing import List


def solve(jobs: List[int], workers: List[int]) -> int:
    a = sorted(jobs)
    b = sorted(workers)
    days = 0
    for x, y in zip(a, b):
        days = max(days, -(-x // y))
    return days
