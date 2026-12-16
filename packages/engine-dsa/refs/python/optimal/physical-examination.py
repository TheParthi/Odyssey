from typing import List


def solve(h1: List[int], h2: List[int]) -> int:
    top = bottom = 0
    for i in range(len(h1)):
        top, bottom = max(top, bottom + h1[i]), max(bottom, top + h2[i])
    return max(top, bottom)
