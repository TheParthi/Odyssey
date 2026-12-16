from typing import Any, List, Optional

def solve(comp: List[List[int]]) -> int:
    n = len(comp)
    used = [False] * n

    def count(i):
        if i == n:
            return 1
        ways = 0
        for j in range(n):
            if comp[i][j] == 1 and not used[j]:
                used[j] = True
                ways = (ways + count(i + 1)) % 1000000007
                used[j] = False
        return ways

    return count(0)
