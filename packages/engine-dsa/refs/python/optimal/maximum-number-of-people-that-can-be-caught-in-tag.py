from typing import Any, List, Optional


def solve(team: List[int], dist: int) -> int:
    count = 0
    j = 0
    n = len(team)
    for i in range(n):
        if team[i] == 1:
            while j < n and (team[j] == 1 or j < i - dist):
                j += 1
            if j < n and j <= i + dist:
                count += 1
                j += 1
    return count
