from typing import Any, List, Optional


def solve(team: List[int], dist: int) -> int:
    taken = [False] * len(team)
    count = 0
    for i in range(len(team)):
        if team[i] == 1:
            lo = max(0, i - dist)
            hi = min(len(team) - 1, i + dist)
            for j in range(lo, hi + 1):
                if team[j] == 0 and not taken[j]:
                    taken[j] = True
                    count += 1
                    break
    return count
