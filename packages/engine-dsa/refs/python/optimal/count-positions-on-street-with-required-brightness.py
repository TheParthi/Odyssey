from typing import List


def solve(n: int, lights: List[List[int]], requirement: List[int]) -> int:
    diff = [0] * (n + 1)
    for p, r in lights:
        diff[max(0, p - r)] += 1
        diff[min(n - 1, p + r) + 1] -= 1
    bright = count = 0
    for pos in range(n):
        bright += diff[pos]
        if bright >= requirement[pos]:
            count += 1
    return count
