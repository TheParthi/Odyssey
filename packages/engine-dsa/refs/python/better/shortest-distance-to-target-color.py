from bisect import bisect_left
from typing import List


def solve(colors: List[int], queries: List[List[int]]) -> List[int]:
    pos: List[List[int]] = [[], [], [], []]
    for j, color in enumerate(colors):
        pos[color].append(j)
    ans: List[int] = []
    for i, c in queries:
        positions = pos[c]
        lo = bisect_left(positions, i)
        best = -1
        if lo < len(positions):
            best = positions[lo] - i
        if lo > 0 and (best == -1 or i - positions[lo - 1] < best):
            best = i - positions[lo - 1]
        ans.append(best)
    return ans
