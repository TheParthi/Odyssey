from typing import List


def solve(data: List[int]) -> int:
    ones = sum(data)
    best = ones
    s = 0
    while s + ones <= len(data):
        inside = sum(data[s:s + ones])
        best = min(best, ones - inside)
        s += 1
    return best
