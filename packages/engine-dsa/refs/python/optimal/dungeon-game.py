from typing import Any, List, Optional

def solve(dungeon: List[List[int]]) -> int:
    m, n = len(dungeon), len(dungeon[0])
    need = [float('inf')] * (n + 1)
    need[n - 1] = 1
    for r in range(m - 1, -1, -1):
        for c in range(n - 1, -1, -1):
            after = min(need[c], need[c + 1])
            need[c] = max(1, after - dungeon[r][c])
    return need[0]
