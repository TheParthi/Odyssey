from typing import List


def solve(costs: List[List[int]]) -> int:
    r, g, b = costs[0]
    for i in range(1, len(costs)):
        r, g, b = costs[i][0] + min(g, b), costs[i][1] + min(r, b), costs[i][2] + min(r, g)
    return min(r, g, b)
