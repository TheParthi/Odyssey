from typing import Any, List, Optional

def solve(n: int, m: int) -> List[int]:
    low = n * n
    high = -1
    team = []

    def split(left, smallest, pairs):
        nonlocal low, high
        if len(team) == m:
            if left == 0:
                low = min(low, pairs)
                high = max(high, pairs)
            return
        s = smallest
        while s * (m - len(team)) <= left:
            team.append(s)
            split(left - s, s, pairs + s * (s - 1) // 2)
            team.pop()
            s += 1

    split(n, 1, 0)
    return [low, high]
