from typing import List


def solve(colors: List[int], queries: List[List[int]]) -> List[int]:
    ans: List[int] = []
    for i, c in queries:
        best = -1
        for j, color in enumerate(colors):
            if color == c and (best == -1 or abs(i - j) < best):
                best = abs(i - j)
        ans.append(best)
    return ans
