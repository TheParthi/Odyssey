from typing import Any, List, Optional
import sys

def solve(points: List[List[int]]) -> int:
    sys.setrecursionlimit(max(10000, 4 * len(points) + 100))
    memo = [[-1] * 4 for _ in points]

    def best(day, last):
        if day < 0:
            return 0
        if memo[day][last] != -1:
            return memo[day][last]
        most = 0
        for task in range(3):
            if task != last:
                most = max(most, points[day][task] + best(day - 1, task))
        memo[day][last] = most
        return most

    return best(len(points) - 1, 3)
