from typing import List


def solve(heights: List[int], drinks: int, ropes: int) -> int:
    best = 0
    for j in range(1, len(heights)):
        climbs = []
        for t in range(1, j + 1):
            if heights[t] > heights[t - 1]:
                climbs.append(heights[t] - heights[t - 1])
        climbs.sort(reverse=True)
        cost = sum(climbs[ropes:])
        if cost > drinks:
            break
        best = j
    return best
