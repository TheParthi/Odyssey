from typing import Any, List, Optional

def solve(dungeon: List[List[int]]) -> int:
    m, n = len(dungeon), len(dungeon[0])

    def need(r, c):
        if r == m - 1 and c == n - 1:
            return max(1, 1 - dungeon[r][c])
        after = float("inf")
        if r + 1 < m:
            after = min(after, need(r + 1, c))
        if c + 1 < n:
            after = min(after, need(r, c + 1))
        return max(1, after - dungeon[r][c])

    return need(0, 0)
