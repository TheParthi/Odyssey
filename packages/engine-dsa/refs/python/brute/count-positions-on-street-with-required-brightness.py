from typing import List


def solve(n: int, lights: List[List[int]], requirement: List[int]) -> int:
    count = 0
    for pos in range(n):
        bright = sum(1 for p, r in lights if p - r <= pos <= p + r)
        if bright >= requirement[pos]:
            count += 1
    return count
